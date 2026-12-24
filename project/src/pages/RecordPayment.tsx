import { useEffect, useMemo, useState } from 'react';
import { CheckCircle2, Receipt } from 'lucide-react';
import {
  supabase,
  PAYMENT_METHODS,
  PaymentMethod,
  currentMonthKey,
  monthLabel,
  monthRange,
} from '@/lib/supabase';
import { loadFamilyTree, FamilyTree } from '@/lib/data';

type Mode = 'consecutive' | 'pick';

export default function RecordPayment() {
  const [tree, setTree] = useState<FamilyTree | null>(null);
  const [loadError, setLoadError] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [busy, setBusy] = useState(false);

  const [memberId, setMemberId] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [startMonth, setStartMonth] = useState(currentMonthKey());
  const [mode, setMode] = useState<Mode>('consecutive');
  const [numMonthsRaw, setNumMonthsRaw] = useState('1');
  const [picked, setPicked] = useState<Set<string>>(new Set());

  const refresh = () => {
    loadFamilyTree()
      .then(setTree)
      .catch(() => setLoadError('Could not load data. Please refresh.'));
  };

  useEffect(refresh, []);

  const member = tree?.members.find((m) => m.id === memberId);
  const plan = tree?.plans.find((p) => p.id === member?.plan_id);
  const monthly = plan ? Number(plan.monthly_price) : 0;

  const numMonths = Math.max(1, Math.min(60, Math.floor(Number(numMonthsRaw) || 0)));
  const consecutiveMonths = useMemo(
    () => (member ? monthRange(startMonth, numMonths) : []),
    [member, startMonth, numMonths]
  );
  const covered = mode === 'consecutive' ? consecutiveMonths : [...picked].sort();
  const total = monthly * covered.length;

  const togglePicked = (key: string) => {
    setPicked((prev) => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');
    if (!member || !plan) {
      setError('Please select a main member with a funeral plan.');
      return;
    }
    if (covered.length === 0) {
      setError('Tick at least one month to pay for.');
      return;
    }
    setBusy(true);
    const groupId = covered.length > 1 ? crypto.randomUUID() : null;
    const today = new Date().toISOString().slice(0, 10);
    try {
      const { error } = await supabase.from('payments').insert(
        covered.map((forMonth) => ({
          member_id: member.id,
          amount: monthly,
          for_month: forMonth,
          method,
          payment_date: today,
          group_id: groupId,
        }))
      );
      if (error) throw error;
      setSuccess(
        `Payment recorded: ${monthLabel(covered[0])}${
          covered.length > 1 ? ` to ${monthLabel(covered[covered.length - 1])}` : ''
        } (${covered.length} month${covered.length === 1 ? '' : 's'}) - R${total.toLocaleString('en-ZA')}.`
      );
      setPicked(new Set());
      setNumMonthsRaw('1');
      setStartMonth(currentMonthKey());
      refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save payment.');
    } finally {
      setBusy(false);
    }
  };

  if (loadError) return <div className="gold-card p-6 text-sm text-red-400">{loadError}</div>;
  if (!tree) return <p className="text-sm text-gray-400 animate-pulse">Loading...</p>;

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h2 className="font-display text-2xl text-white">Record Payment</h2>
        <p className="text-sm text-gray-400 mt-1">
          Total is always monthly amount x number of months. No discounts.
        </p>
      </div>

      {error && (
        <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3">{error}</p>
      )}
      {success && (
        <p className="text-sm text-emerald-400 bg-emerald-500/10 border border-emerald-500/30 rounded-lg px-4 py-3">
          {success}
        </p>
      )}

      <form onSubmit={submit} className="gold-card p-5 sm:p-6 space-y-5">
        <label className="block">
          <span className="block text-xs uppercase tracking-wider text-gray-400 mb-1.5">Main Member</span>
          <select
            required
            value={memberId}
            onChange={(e) => setMemberId(e.target.value)}
            className="input-dark"
          >
            <option value="">Choose member...</option>
            {tree.members.map((m) => {
              const p = tree.plans.find((pl) => pl.id === m.plan_id);
              return (
                <option key={m.id} value={m.id}>
                  {m.full_name}{p ? ` - ${p.name} (R${Number(p.monthly_price)}/mo)` : ''}
                </option>
              );
            })}
          </select>
        </label>

        <div className="grid sm:grid-cols-2 gap-4">
          <label className="block">
            <span className="block text-xs uppercase tracking-wider text-gray-400 mb-1.5">Plan Amount</span>
            <div className="input-dark flex items-center justify-between">
              <span>{plan ? plan.name : '-'}</span>
              <span className="text-gold font-medium">R{monthly}/month</span>
            </div>
          </label>

          <label className="block">
            <span className="block text-xs uppercase tracking-wider text-gray-400 mb-1.5">Payment Method</span>
            <select
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              className="input-dark"
            >
              {PAYMENT_METHODS.map((m) => (
                <option key={m.value} value={m.value}>{m.label}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="border-t border-gold/15 pt-5 space-y-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setMode('consecutive')}
              className={`rounded-full px-4 py-1.5 text-xs uppercase tracking-wider transition-colors ${
                mode === 'consecutive' ? 'bg-gold text-night-900 font-semibold' : 'text-gray-400 hover:text-gold border border-gold/30'
              }`}
            >
              Months in a row
            </button>
            <button
              type="button"
              onClick={() => setMode('pick')}
              className={`rounded-full px-4 py-1.5 text-xs uppercase tracking-wider transition-colors ${
                mode === 'pick' ? 'bg-gold text-night-900 font-semibold' : 'text-gray-400 hover:text-gold border border-gold/30'
              }`}
            >
              Tick specific months
            </button>
          </div>

          {mode === 'consecutive' ? (
            <div className="grid sm:grid-cols-2 gap-4">
              <label className="block">
                <span className="block text-xs uppercase tracking-wider text-gray-400 mb-1.5">Start Month</span>
                <input
                  type="month"
                  value={startMonth}
                  onChange={(e) => setStartMonth(e.target.value || currentMonthKey())}
                  className="input-dark"
                />
              </label>
              <label className="block">
                <span className="block text-xs uppercase tracking-wider text-gray-400 mb-1.5">
                  Number of Months (type any number)
                </span>
                <input
                  type="number"
                  min={1}
                  max={60}
                  value={numMonths}
                  onChange={(e) => setNumMonthsRaw(e.target.value)}
                  className="input-dark"
                />
              </label>
              <div className="sm:col-span-2">
                <span className="block text-xs uppercase tracking-wider text-gray-400 mb-1.5">Quick Buttons</span>
                <div className="flex gap-2">
                  {[1, 3, 6, 12].map((n) => (
                    <button
                      key={n}
                      type="button"
                      onClick={() => setNumMonthsRaw(String(n))}
                      className={`rounded-full px-5 py-1.5 text-sm transition-colors ${
                        numMonthsRaw === String(n)
                          ? 'bg-gold text-night-900 font-semibold'
                          : 'border border-gold/30 text-gray-300 hover:text-gold hover:border-gold'
                      }`}
                    >
                      {n}
                    </button>
                  ))}
                </div>
              </div>
              <div className="sm:col-span-2 text-xs text-gray-500">
                Covering: {consecutiveMonths.map(monthLabel).join(', ')}
              </div>
            </div>
          ) : (
            <div>
              <span className="block text-xs uppercase tracking-wider text-gray-400 mb-2">
                Tick the months to pay for
              </span>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {monthRange(currentMonthKey(), 12).map((key) => (
                  <button
                    key={key}
                    type="button"
                    onClick={() => togglePicked(key)}
                    className={`flex items-center gap-1.5 rounded-lg border px-3 py-2 text-xs transition-colors ${
                      picked.has(key)
                        ? 'border-gold bg-gold/15 text-gold'
                        : 'border-gold/25 text-gray-400 hover:border-gold/60'
                    }`}
                  >
                    <CheckCircle2 className={`w-3.5 h-3.5 ${picked.has(key) ? 'text-gold' : 'text-gray-600'}`} />
                    {monthLabel(key)}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

        <div className="border-t border-gold/15 pt-5">
          <div className="flex items-center justify-between rounded-lg bg-night-800 border border-gold/30 px-5 py-4">
            <span className="flex items-center gap-2 text-sm text-gray-300">
              <Receipt className="w-4 h-4 text-gold" />
              R{monthly} x {covered.length} month{covered.length === 1 ? '' : 's'}
            </span>
            <span className="font-display text-2xl text-gold">= R{total.toLocaleString('en-ZA')}</span>
          </div>
        </div>

        {member && owedSummary(tree, memberId, covered) && (
          <p className="text-xs text-gray-400">{owedSummary(tree, memberId, covered)}</p>
        )}

        <button type="submit" disabled={busy || covered.length === 0} className="btn-gold w-full sm:w-auto">
          {busy ? 'Saving...' : `Save Payment - R${total.toLocaleString('en-ZA')}`}
        </button>
      </form>
    </div>
  );
}

function owedSummary(tree: FamilyTree, memberId: string, covered: string[]): string | null {
  const owed = tree.payments
    .filter((p) => p.member_id === memberId)
    .map((p) => p.for_month);
  const unpaidCovered = covered.filter((k) => !owed.includes(k)).length;
  const alreadyPaid = covered.length - unpaidCovered;
  if (alreadyPaid === 0) return null;
  return `Note: ${alreadyPaid} of the selected month${alreadyPaid === 1 ? 's' : ''} already has a payment recorded. Saving again will add a second payment for ${alreadyPaid === 1 ? 'that month' : 'those months'}.`;
}
