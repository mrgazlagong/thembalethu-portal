import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, RefreshCw, UserPlus, Users, Wallet } from 'lucide-react';
import { supabase, Member, PaymentMethod, currentMonthKey, monthLabel, METHOD_LABELS } from '@/lib/supabase';
import { loadFamilyTree, computeMissed, FamilyTree } from '@/lib/data';

type Props = {
  isAdmin: boolean;
  goto: (nav: string) => void;
  openMember: (id: string) => void;
};

export default function Overview({ isAdmin, goto, openMember }: Props) {
  const [tree, setTree] = useState<FamilyTree | null>(null);
  const [error, setError] = useState('');
  const [busyMember, setBusyMember] = useState<string | null>(null);

  const refresh = () => {
    loadFamilyTree()
      .then(setTree)
      .catch(() => setError('Could not load data. Please refresh.'));
  };

  useEffect(refresh, []);

  const markPaid = async (member: Member) => {
    setBusyMember(member.id);
    setError('');
    const { error } = await supabase.from('payments').insert({
      member_id: member.id,
      amount: (tree?.plans.find((pl) => pl.id === member.plan_id)?.monthly_price) ?? 0,
      for_month: currentMonthKey(),
      method: 'cash' as PaymentMethod,
      payment_date: new Date().toISOString().slice(0, 10),
    });
    if (error) setError('Could not mark as paid. Please try again.');
    setBusyMember(null);
    refresh();
  };

  if (error && !tree) {
    return (
      <div className="gold-card p-6 text-sm text-red-400">{error}</div>
    );
  }
  if (!tree) return <p className="text-sm text-gray-400 animate-pulse">Loading overview...</p>;

  const thisMonth = currentMonthKey();
  const missed = computeMissed(tree);
  const collectedThisMonth = tree.payments
    .filter((p) => p.payment_date.slice(0, 7) === thisMonth)
    .reduce((sum, p) => sum + Number(p.amount), 0);
  const paidUpCount = tree.members.filter(
    (m) => !missed.some((e) => e.member.id === m.id)
  ).length;

  const recent = [...tree.payments]
    .sort((a, b) => (b.created_at ?? '').localeCompare(a.created_at ?? ''))
    .slice(0, 10);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-2xl text-white">
          {isAdmin ? 'Admin Overview' : 'Dashboard'}
        </h2>
        <p className="text-sm text-gray-400 mt-1">
          Welcome back, {isAdmin ? 'Admin' : 'Staff'}! Here's what's happening today.
        </p>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-3 gap-4">
        <StatCard icon={<Users className="w-5 h-5" />} label="Total Members" value={tree.members.length} />
        <StatCard icon={<UserPlus className="w-5 h-5" />} label="Dependants On Cover" value={tree.subMembers.length} />
        <StatCard icon={<Wallet className="w-5 h-5" />} label="Payments Recorded" value={tree.payments.length} />
        <StatCard
          icon={<Wallet className="w-5 h-5" />}
          label="Collected This Month (R)"
          value={'R' + collectedThisMonth.toLocaleString('en-ZA')}
        />
        <StatCard icon={<CheckCircle2 className="w-5 h-5" />} label="Paid Up" value={paidUpCount} />
        <StatCard icon={<AlertTriangle className="w-5 h-5" />} label="Missed Payments" value={missed.length} />
      </div>

      {error && (
        <p className="text-sm text-red-400 bg-red-500/10 border border-red-500/30 rounded-lg px-4 py-3">{error}</p>
      )}

      <div>
        <h3 className="gold-title text-sm uppercase tracking-wider mb-3">Missed Payments</h3>
        {missed.length === 0 ? (
          <div className="gold-card p-6 text-sm text-gray-400">No missed payments. Everyone is up to date.</div>
        ) : (
          <div className="gold-card divide-y divide-gold/10">
            {missed.map(({ member, months }) => (
              <div key={member.id} className="flex flex-wrap items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">
                  <button
                    onClick={() => openMember(member.id)}
                    className="text-sm text-white hover:text-gold transition-colors"
                  >
                    {member.full_name}
                  </button>
                  <p className="text-xs text-gray-500">
                    {member.branch} · missed {months.map(monthLabel).join(', ')}
                  </p>
                </div>
                <button
                  onClick={() => markPaid(member)}
                  disabled={busyMember === member.id}
                  className="rounded-full bg-gold px-5 py-1.5 text-xs font-bold uppercase tracking-wider text-night-900 transition-all hover:bg-gold-bright hover:shadow-[0_0_16px_rgba(212,175,55,0.35)] active:scale-95 disabled:opacity-50"
                >
                  {busyMember === member.id ? 'Saving...' : 'Mark Paid'}
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div>
        <div className="flex items-center justify-between mb-3">
          <h3 className="gold-title text-sm uppercase tracking-wider">Recent Payments (Last 10)</h3>
          <button
            onClick={refresh}
            className="text-gray-400 hover:text-gold p-1"
            aria-label="Refresh"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
        {recent.length === 0 ? (
          <div className="gold-card p-6 text-sm text-gray-400">No payments captured yet.</div>
        ) : (
          <div className="gold-card overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-[11px] uppercase tracking-wider text-gray-500 border-b border-gold/15">
                  <th className="px-4 py-3 font-medium">Name</th>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Method</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gold/10">
                {recent.map((p) => {
                  const member = tree.members.find((m) => m.id === p.member_id);
                  const plan = tree.plans.find((pl) => pl.id === member?.plan_id);
                  return (
                    <tr key={p.id} className="hover:bg-gold/5">
                      <td className="px-4 py-3 text-white">{member?.full_name ?? 'Unknown'}</td>
                      <td className="px-4 py-3 text-gray-300">{plan?.name ?? '-'}</td>
                      <td className="px-4 py-3 text-gold">R{Number(p.amount).toLocaleString('en-ZA')}</td>
                      <td className="px-4 py-3 text-gray-300">{METHOD_LABELS[p.method]}</td>
                      <td className="px-4 py-3">
                        <span className="rounded-full bg-emerald-400/15 text-emerald-300 text-xs px-3 py-1">
                          Paid
                        </span>
                      </td>
                      <td className="px-4 py-3 text-gray-400">{p.payment_date}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <button
        onClick={() => goto('Payments')}
        className="btn-gold"
      >
        Record Payment
      </button>
    </div>
  );
}

function StatCard({ icon, label, value }: { icon: React.ReactNode; label: string; value: number | string }) {
  return (
    <div className="gold-card p-4 flex items-center gap-3">
      <div className="w-10 h-10 rounded-lg bg-gold/15 border border-gold/30 flex items-center justify-center text-gold shrink-0">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-[11px] uppercase tracking-wider text-gray-400 truncate">{label}</p>
        <p className="text-xl font-semibold text-white">{value}</p>
      </div>
    </div>
  );
}
