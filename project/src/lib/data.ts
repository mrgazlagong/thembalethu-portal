import {
  supabase,
  Member,
  SubMember,
  Payment,
  PaymentWithMember,
  Plan,
  currentMonthKey,
  monthRange,
} from './supabase';

export type FamilyTree = {
  members: Member[];
  subMembers: SubMember[];
  payments: Payment[];
  plans: Plan[];
};

export async function loadFamilyTree(): Promise<FamilyTree> {
  const [m, s, p, pl] = await Promise.all([
    supabase.from('members').select('*').order('full_name'),
    supabase.from('sub_members').select('*').order('full_name'),
    supabase.from('payments').select('*').order('payment_date', { ascending: false }),
    supabase.from('plans').select('*').order('monthly_price'),
  ]);
  if (m.error) throw m.error;
  if (s.error) throw s.error;
  if (p.error) throw p.error;
  if (pl.error) throw pl.error;
  return { members: m.data, subMembers: s.data, payments: p.data, plans: pl.data };
}

export async function loadRecentPayments(limit: number): Promise<PaymentWithMember[]> {
  const { data, error } = await supabase
    .from('payments')
    .select('*, members(id, full_name, plan_id)')
    .order('created_at', { ascending: false })
    .limit(limit);
  if (error) throw error;
  return data;
}

/** Months between join month and current month inclusive (the months they should have paid). */
export function monthsOwed(joinDate: string): string[] {
  const [y, m] = joinDate.split('-').map(Number);
  const joinKey = `${y}-${String(m).padStart(2, '0')}`;
  const months = monthRange(joinKey, 60); // cap lookahead at 5 years
  const now = currentMonthKey();
  return months.filter((k) => k <= now);
}

/** Map of member_id -> set of paid month keys. */
export function paidMonthsByMember(payments: Payment[]): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>();
  for (const p of payments) {
    let set = map.get(p.member_id);
    if (!set) {
      set = new Set();
      map.set(p.member_id, set);
    }
    set.add(p.for_month);
  }
  return map;
}

export type MissedEntry = { member: Member; months: string[] };

/** Members owing at least one unpaid month up to now, earliest first. */
export function computeMissed(tree: FamilyTree): MissedEntry[] {
  const paid = paidMonthsByMember(tree.payments);
  const out: MissedEntry[] = [];
  for (const member of tree.members) {
    const owed = monthsOwed(member.join_date).filter(
      (k) => !paid.get(member.id)?.has(k)
    );
    if (owed.length > 0) out.push({ member, months: owed });
  }
  out.sort((a, b) => a.months[0].localeCompare(b.months[0]));
  return out;
}

export type HistoryGroup = {
  groupId: string | null;
  method: Payment['method'];
  paymentDate: string;
  months: string[];
  total: number;
};

/** Group a member's payments into history rows: consecutive months sharing a group run together. */
export function buildHistory(payments: Payment[]): HistoryGroup[] {
  const singles = payments.filter((p) => !p.group_id);
  const groups = payments.filter((p) => p.group_id);

  const byGroup = new Map<string, Payment[]>();
  for (const p of groups) {
    const arr = byGroup.get(p.group_id!) ?? [];
    arr.push(p);
    byGroup.set(p.group_id!, arr);
  }

  const rows: HistoryGroup[] = [];
  for (const [, arr] of byGroup) {
    arr.sort((a, b) => a.for_month.localeCompare(b.for_month));
    rows.push({
      groupId: arr[0].group_id,
      method: arr[0].method,
      paymentDate: arr[0].payment_date,
      months: arr.map((p) => p.for_month),
      total: arr.reduce((s, p) => s + Number(p.amount), 0),
    });
  }
  for (const p of singles) {
    rows.push({
      groupId: null,
      method: p.method,
      paymentDate: p.payment_date,
      months: [p.for_month],
      total: Number(p.amount),
    });
  }
  return rows.sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
}
