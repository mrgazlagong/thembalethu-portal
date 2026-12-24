import { useEffect, useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, Plus, Search, UserPlus } from 'lucide-react';
import { supabase, COMPANY, Member, idNumberValid, monthLabel } from '@/lib/supabase';
import { loadFamilyTree, computeMissed, FamilyTree } from '@/lib/data';

type Props = {
  openMember: (id: string) => void;
  goto: (nav: string) => void;
};

const emptyForm = {
  full_name: '',
  id_number: '',
  phone: '',
  branch: '',
  plan_id: '',
  join_date: new Date().toISOString().slice(0, 10),
  address: '',
};

export default function Members({ openMember, goto }: Props) {
  const [tree, setTree] = useState<FamilyTree | null>(null);
  const [error, setError] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [formError, setFormError] = useState('');
  const [busy, setBusy] = useState(false);
  const [query, setQuery] = useState('');

  const refresh = () => {
    loadFamilyTree()
      .then(setTree)
      .catch(() => setError('Could not load members. Please refresh.'));
  };

  useEffect(refresh, []);

  const missedMap = useMemo(() => {
    const map = new Map<string, string[]>();
    if (tree) for (const e of computeMissed(tree)) map.set(e.member.id, e.months);
    return map;
  }, [tree]);

  const filtered = useMemo(() => {
    if (!tree) return [];
    const q = query.trim().toLowerCase();
    if (!q) return tree.members;
    return tree.members.filter(
      (m) =>
        m.full_name.toLowerCase().includes(q) ||
        m.phone.toLowerCase().includes(q) ||
        m.id_number.includes(q)
    );
  }, [tree, query]);

  if (error && !tree) return <div className="gold-card p-6 text-sm text-red-400">{error}</div>;
  if (!tree) return <p className="text-sm text-gray-400 animate-pulse">Loading members...</p>;

  const planById = (id: string | null) => tree.plans.find((p) => p.id === id);

  const set = (key: keyof typeof emptyForm, value: string) =>
    setForm((f) => ({ ...f, [key]: value }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');
    if (!idNumberValid(form.id_number)) {
      setFormError('ID Number must be a valid 13-digit South African ID number.');
      return;
    }
    if (!form.branch) {
      setFormError('Please choose a branch.');
      return;
    }
    if (!form.plan_id) {
      setFormError('Please choose a funeral plan.');
      return;
    }
    setBusy(true);
    try {
      const { error } = await supabase.from('members').insert({
        full_name: form.full_name.trim(),
        id_number: form.id_number,
        phone: form.phone.trim(),
        branch: form.branch,
        plan_id: form.plan_id,
        join_date: form.join_date,
        address: form.address.trim(),
        status: 'active',
      });
      if (error) throw error;
      setForm(emptyForm);
      setShowForm(false);
      refresh();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Could not save member.');
    } finally {
      setBusy(false);
    }
  };

  const selectedPlan = planById(form.plan_id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-2xl text-white">Members</h2>
          <p className="text-sm text-gray-400 mt-1">{tree.members.length} main member{tree.members.length === 1 ? '' : 's'}</p>
        </div>
        <button onClick={() => setShowForm((v) => !v)} className="btn-gold">
          <UserPlus className="w-4 h-4" /> {showForm ? 'Close Form' : 'Add Main Member'}
        </button>
      </div>

      <div className="relative max-w-md">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-gold/60" />
        <input
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="Search by name or phone..."
          className="input-dark pl-11 rounded-full"
        />
      </div>

      {showForm && (
        <form onSubmit={submit} className="gold-card p-5 sm:p-6 space-y-4">
          <h3 className="gold-title text-sm uppercase tracking-wider">Add Main Member</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <Field label="Full Name">
              <input
                required
                value={form.full_name}
                onChange={(e) => set('full_name', e.target.value)}
                className="input-dark"
                placeholder="Full name"
              />
            </Field>
            <Field label="ID Number (13 digits)">
              <input
                required
                inputMode="numeric"
                maxLength={13}
                value={form.id_number}
                onChange={(e) => set('id_number', e.target.value.replace(/\D/g, ''))}
                className="input-dark"
                placeholder="e.g. 8501015800085"
              />
            </Field>
            <Field label="Phone Number">
              <input
                required
                type="tel"
                value={form.phone}
                onChange={(e) => set('phone', e.target.value)}
                className="input-dark"
                placeholder="e.g. 082 123 4567"
              />
            </Field>
            <Field label="Branch">
              <select
                required
                value={form.branch}
                onChange={(e) => set('branch', e.target.value)}
                className="input-dark"
              >
                <option value="">Choose branch...</option>
                {COMPANY.branches.map((b) => (
                  <option key={b} value={b}>{b}</option>
                ))}
              </select>
            </Field>
            <Field label="Funeral Plan Signed For">
              <select
                required
                value={form.plan_id}
                onChange={(e) => set('plan_id', e.target.value)}
                className="input-dark"
              >
                <option value="">Choose plan...</option>
                {tree.plans.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name} - R{Number(p.monthly_price)}/month
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Join Date">
              <input
                required
                type="date"
                value={form.join_date}
                onChange={(e) => set('join_date', e.target.value)}
                className="input-dark"
              />
            </Field>
          </div>
          <Field label="Address">
            <textarea
              required
              rows={2}
              value={form.address}
              onChange={(e) => set('address', e.target.value)}
              className="input-dark resize-none"
              placeholder="Residential address"
            />
          </Field>

          {selectedPlan && (
            <div className="border border-gold/30 rounded-lg bg-night-800 p-4">
              <p className="text-sm text-gold font-medium">
                {selectedPlan.name} - R{Number(selectedPlan.monthly_price)}/month
              </p>
              <ul className="mt-2 grid sm:grid-cols-2 gap-x-4 gap-y-1">
                {selectedPlan.benefits.map((b) => (
                  <li key={b} className="text-xs text-gray-300 flex items-start gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-gold mt-0.5 shrink-0" /> {b}
                  </li>
                ))}
              </ul>
              <p className="mt-2 text-[11px] text-gray-500">
                {selectedPlan.waiting_period} · {selectedPlan.cross_over_period}
              </p>
            </div>
          )}

          {formError && (
            <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3">
              {formError}
            </p>
          )}

          <button type="submit" disabled={busy} className="btn-gold">
            {busy ? 'Saving...' : 'Save Member'}
          </button>
        </form>
      )}

      {filtered.length === 0 ? (
        <div className="gold-card p-6 text-sm text-gray-400 flex items-center gap-2">
          <Plus className="w-4 h-4 text-gold" /> No members found. Use "Add Main Member" to create the first one.
        </div>
      ) : (
        <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
          {filtered.map((m) => {
            const plan = planById(m.plan_id);
            const subCount = tree.subMembers.filter((s) => s.member_id === m.id).length;
            const missedMonths = missedMap.get(m.id);
            return (
              <button
                key={m.id}
                onClick={() => openMember(m.id)}
                className="gold-card p-5 text-left transition-all hover:border-gold hover:shadow-[0_0_20px_rgba(212,175,55,0.15)]"
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-white font-medium">{m.full_name}</p>
                    <p className="text-xs text-gray-500 mt-0.5">ID: {m.id_number}</p>
                  </div>
                  {missedMonths && missedMonths.length > 0 ? (
                    <span className="shrink-0 rounded-full bg-red-400/15 text-red-300 text-[11px] px-3 py-1 flex items-center gap-1">
                      <AlertTriangle className="w-3 h-3" /> Missed
                    </span>
                  ) : (
                    <span className="shrink-0 rounded-full bg-emerald-400/15 text-emerald-300 text-[11px] px-3 py-1">
                      Paid
                    </span>
                  )}
                </div>
                <dl className="mt-3 space-y-1 text-xs text-gray-400">
                  <div className="flex justify-between gap-2"><dt>Phone</dt><dd className="text-gray-300">{m.phone}</dd></div>
                  <div className="flex justify-between gap-2"><dt>Branch</dt><dd className="text-gray-300 text-right">{m.branch}</dd></div>
                  <div className="flex justify-between gap-2">
                    <dt>Plan</dt>
                    <dd className="text-gray-300">{plan ? `${plan.name} (R${Number(plan.monthly_price)}/mo)` : '-'}</dd>
                  </div>
                  <div className="flex justify-between gap-2"><dt>Sub-Members</dt><dd className="text-gray-300">{subCount}</dd></div>
                  {missedMonths && missedMonths.length > 0 && (
                    <div className="flex justify-between gap-2">
                      <dt>Owes</dt>
                      <dd className="text-red-300 text-right">{missedMonths.map(monthLabel).join(', ')}</dd>
                    </div>
                  )}
                </dl>
              </button>
            );
          })}
        </div>
      )}
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="block text-xs uppercase tracking-wider text-gray-400 mb-1.5">{label}</span>
      {children}
    </label>
  );
}
