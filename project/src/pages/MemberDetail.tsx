import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Plus, UserPlus } from 'lucide-react';
import { supabase, SubMember, RELATIONSHIPS, idNumberValid, monthLabel, METHOD_LABELS } from '@/lib/supabase';
import { loadFamilyTree, monthsOwed, paidMonthsByMember, buildHistory, FamilyTree } from '@/lib/data';

type Props = {
  memberId: string;
  onBack: () => void;
  goto: (nav: string) => void;
};

const emptySub = {
  full_name: '',
  id_number: '',
  relationship: '',
  date_of_birth: '',
};

export default function MemberDetail({ memberId, onBack, goto }: Props) {
  const [tree, setTree] = useState<FamilyTree | null>(null);
  const [error, setError] = useState('');
  const [showSubForm, setShowSubForm] = useState(false);
  const [subForm, setSubForm] = useState(emptySub);
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);

  const refresh = () => {
    loadFamilyTree()
      .then(setTree)
      .catch(() => setError('Could not load member. Please refresh.'));
  };

  useEffect(refresh, []);

  if (error && !tree) return <div className="gold-card p-6 text-sm text-red-400">{error}</div>;
  if (!tree) return <p className="text-sm text-gray-400 animate-pulse">Loading member...</p>;

  const member = tree.members.find((m) => m.id === memberId);
  if (!member) {
    return (
      <div className="space-y-4">
        <div className="gold-card p-6 text-sm text-gray-400">Member not found.</div>
        <BackButton onClick={onBack} />
      </div>
    );
  }

  const plan = tree.plans.find((p) => p.id === member.plan_id);
  const subs = tree.subMembers.filter((s) => s.member_id === memberId);
  const payments = tree.payments.filter((p) => p.member_id === memberId);
  const paid = paidMonthsByMember(tree.payments).get(memberId) ?? new Set<string>();
  const owed = monthsOwed(member.join_date).filter((k) => !paid.has(k));
  const history = buildHistory(payments);

  const setSub = (key: keyof typeof emptySub, value: string) =>
    setSubForm((f) => ({ ...f, [key]: value }));

  const addSub = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!idNumberValid(subForm.id_number)) {
      setFormError('ID Number must be a valid 13-digit South African ID number.');
      return;
    }
    if (!subForm.relationship) {
      setFormError('Please choose the relationship to the main member.');
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.from('sub_members').insert({
        member_id: memberId,
        full_name: subForm.full_name.trim(),
        id_number: subForm.id_number,
        relationship: subForm.relationship,
        date_of_birth: subForm.date_of_birth || null,
      });
      if (error) throw error;
      setSubForm(emptySub);
      setShowSubForm(false);
      refresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save sub-member.');
    } finally {
      setBusy(false);
    }
  };

  const markPaid = async () => {
    if (!plan) return;
    setBusy(true);
    setError('');
    const { error } = await supabase.from('payments').insert({
      member_id: memberId,
      amount: plan.monthly_price,
      for_month: owed[0],
      method: 'cash',
      payment_date: new Date().toISOString().slice(0, 10),
    });
    if (error) setError('Could not record payment. Please try again.');
    setBusy(false);
    refresh();
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-3">
        <button
          onClick={onBack}
          className="p-2 text-gray-400 hover:text-gold rounded-lg border border-gold/20 hover:border-gold/50 transition-colors"
          aria-label="Back to members"
        >
          <ArrowLeft className="w-4 h-4" />
        </button>
        <h2 className="font-display text-2xl text-white">{member.full_name}</h2>
        {owed.length === 0 ? (
          <span className="ml-auto rounded-full bg-emerald-400/15 text-emerald-300 text-xs px-3 py-1">Paid</span>
        ) : (
          <span className="ml-auto rounded-full bg-red-400/15 text-red-300 text-xs px-3 py-1">
            Owes {monthLabel(owed[0])}
            {owed.length > 1 ? ` + ${owed.length - 1} more` : ''}
          </span>
        )}
      </div>

      {error && (
        <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3">{error}</p>
      )}

      <div className="gold-card p-5">
        <h3 className="gold-title text-sm uppercase tracking-wider mb-3">Main Member</h3>
        <dl className="grid sm:grid-cols-2 gap-x-6 gap-y-2 text-sm">
          <Row label="Full Name" value={member.full_name} />
          <Row label="ID Number" value={member.id_number} />
          <Row label="Phone" value={member.phone} />
          <Row label="Branch" value={member.branch} />
          <Row
            label="Funeral Plan Signed For"
            value={plan ? `${plan.name} - R${Number(plan.monthly_price)}/month` : '-'}
          />
          <Row label="Join Date" value={member.join_date} />
          <Row label="Address" value={member.address || '-'} />
          <Row label="Sub-Members" value={String(subs.length)} />
        </dl>
        {plan && (
          <div className="mt-4 border-t border-gold/15 pt-3">
            <p className="text-xs uppercase tracking-wider text-gray-400 mb-2">Plan Benefits</p>
            <ul className="grid sm:grid-cols-2 gap-x-4 gap-y-1">
              {plan.benefits.map((b) => (
                <li key={b} className="text-xs text-gray-300 flex items-start gap-1.5">
                  <CheckCircle2 className="w-3.5 h-3.5 text-gold mt-0.5 shrink-0" /> {b}
                </li>
              ))}
            </ul>
            <p className="mt-2 text-[11px] text-gray-500">
              {plan.waiting_period} · {plan.cross_over_period}
            </p>
          </div>
        )}
        {owed.length > 0 && (
          <div className="mt-4 border-t border-gold/15 pt-4 flex flex-wrap items-center gap-3">
            <p className="text-sm text-red-300">
              Outstanding: {owed.map(monthLabel).join(', ')}
            </p>
            <button
              onClick={markPaid}
              disabled={busy}
              className="ml-auto rounded-full bg-gold px-6 py-2 text-xs font-bold uppercase tracking-wider text-night-900 hover:bg-gold-bright active:scale-95 disabled:opacity-50"
            >
              {busy ? 'Saving...' : 'Mark Paid'}
            </button>
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="gold-title text-sm uppercase tracking-wider">Sub-Members ({subs.length})</h3>
          <button onClick={() => setShowSubForm((v) => !v)} className="btn-gold !px-4 !py-2">
            <UserPlus className="w-4 h-4" /> {showSubForm ? 'Close' : 'Add Sub-Member'}
          </button>
        </div>

        {showSubForm && (
          <form onSubmit={addSub} className="gold-card p-5 space-y-4 mb-4">
            <div className="grid sm:grid-cols-2 gap-4">
              <SubField label="Full Name">
                <input
                  required
                  value={subForm.full_name}
                  onChange={(e) => setSub('full_name', e.target.value)}
                  className="input-dark"
                  placeholder="Full name"
                />
              </SubField>
              <SubField label="ID Number (13 digits)">
                <input
                  required
                  inputMode="numeric"
                  maxLength={13}
                  value={subForm.id_number}
                  onChange={(e) => setSub('id_number', e.target.value.replace(/\D/g, ''))}
                  className="input-dark"
                  placeholder="e.g. 8501015800085"
                />
              </SubField>
              <SubField label="Relationship to Main Member">
                <select
                  required
                  value={subForm.relationship}
                  onChange={(e) => setSub('relationship', e.target.value)}
                  className="input-dark"
                >
                  <option value="">Choose relationship...</option>
                  {RELATIONSHIPS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </SubField>
              <SubField label="Date of Birth">
                <input
                  required
                  type="date"
                  value={subForm.date_of_birth}
                  onChange={(e) => setSub('date_of_birth', e.target.value)}
                  className="input-dark"
                />
              </SubField>
            </div>
            {formError && (
              <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3">
                {formError}
              </p>
            )}
            <button type="submit" disabled={busy} className="btn-gold">
              {busy ? 'Saving...' : 'Save Sub-Member'}
            </button>
          </form>
        )}

        {subs.length === 0 ? (
          <div className="gold-card p-6 text-sm text-gray-400 flex items-center gap-2">
            <Plus className="w-4 h-4 text-gold" /> No sub-members yet.
          </div>
        ) : (
          <div className="gold-card divide-y divide-gold/10">
            {subs.map((s: SubMember) => (
              <div key={s.id} className="flex items-center justify-between px-4 py-3">
                <div>
                  <p className="text-sm text-white">{s.full_name}</p>
                  <p className="text-xs text-gray-500">ID: {s.id_number}</p>
                </div>
                <span className="rounded-full bg-gold/15 text-gold text-xs px-3 py-1">{s.relationship}</span>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="gold-title text-sm uppercase tracking-wider">Payment History</h3>
          <button onClick={() => goto('Payments')} className="btn-gold !px-4 !py-2">
            Record Payment
          </button>
        </div>
        {history.length === 0 ? (
          <div className="gold-card p-6 text-sm text-gray-400">No payments recorded yet.</div>
        ) : (
          <div className="gold-card divide-y divide-gold/10">
            {history.map((h, i) => {
              const first = monthLabel(h.months[0]);
              const last = monthLabel(h.months[h.months.length - 1]);
              const range = h.months.length === 1 ? first : `${first} - ${last}`;
              return (
                <div key={h.groupId ?? `${h.paymentDate}-${i}`} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                  <div>
                    <p className="text-sm text-white">
                      {range} ({h.months.length} month{h.months.length === 1 ? '' : 's'})
                    </p>
                    <p className="text-xs text-gray-500">
                      {METHOD_LABELS[h.method]} · {h.paymentDate}
                    </p>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-gold text-sm font-medium">R{h.total.toLocaleString('en-ZA')}</span>
                    <span className="rounded-full bg-emerald-400/15 text-emerald-300 text-xs px-3 py-1">Paid</span>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}

function BackButton({ onClick }: { onClick: () => void }) {
  return (
    <button onClick={onClick} className="text-sm text-gold hover:text-gold-bright flex items-center gap-2">
      <ArrowLeft className="w-4 h-4" /> Back to Members
    </button>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="text-gray-400">{label}</dt>
      <dd className="text-gray-200 text-right">{value}</dd>
    </div>
  );
}

function SubField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs uppercase tracking-wider text-gray-400 mb-1.5">{label}</span>
      {children}
    </label>
  );
}
