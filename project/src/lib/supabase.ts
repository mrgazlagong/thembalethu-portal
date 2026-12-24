import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(supabaseUrl, supabaseAnonKey);

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  role: 'admin' | 'staff';
  created_at: string;
};

export type Plan = {
  id: string;
  name: string;
  monthly_price: number;
  benefits: string[];
  waiting_period: string;
  cross_over_period: string;
};

export type Member = {
  id: string;
  full_name: string;
  phone: string;
  id_number: string;
  address: string;
  plan_id: string | null;
  branch: string;
  status: 'active' | 'lapsed' | 'waiting';
  join_date: string;
  created_at: string;
};

export type SubMember = {
  id: string;
  member_id: string;
  full_name: string;
  id_number: string;
  relationship: 'Spouse' | 'Child' | 'Parent' | 'Other';
  date_of_birth: string | null;
};

export type PaymentMethod = 'cash' | 'card' | 'voucher' | 'once_off';

export type Payment = {
  id: string;
  member_id: string;
  amount: number;
  payment_date: string;
  for_month: string;
  method: PaymentMethod;
  notes: string;
  group_id: string | null;
  created_at: string;
};

export type PaymentWithMember = Payment & {
  members: { id: string; full_name: string; plan_id: string | null } | null;
};

export const COMPANY = {
  name: 'Thembalethu Funeral Services',
  tagline: 'A Legacy of Dignity',
  phone: '082 359 2647',
  email: 'thembalethuthemba322@gmail.com',
  registration: '2014/204461/7',
  address: 'P.O. BOX 91, KANYAMAZANE 1214',
  branches: ['Carolina', 'Diepdate', 'Dandonald', 'Crossin', 'Marchado (entokozweni)', 'Elukwatini - Head Office'],
};

export const PAYMENT_METHODS: { value: PaymentMethod; label: string }[] = [
  { value: 'cash', label: 'Cash' },
  { value: 'card', label: 'Card' },
  { value: 'voucher', label: 'Voucher' },
  { value: 'once_off', label: 'Once-off' },
];

export const METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'Cash',
  card: 'Card',
  voucher: 'Voucher',
  once_off: 'Once-off',
};

export const RELATIONSHIPS = ['Spouse', 'Child', 'Parent', 'Other'] as const;

/* ---------- month helpers: months are "YYYY-MM" strings ---------- */

export function currentMonthKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
}

export function monthLabel(key: string): string {
  const [y, m] = key.split('-').map(Number);
  const names = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return `${names[m - 1]} ${y}`;
}

export function monthRange(startKey: string, count: number): string[] {
  const [y, m] = startKey.split('-').map(Number);
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    const d = new Date(Date.UTC(y, m - 1 + i, 1));
    out.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`);
  }
  return out;
}

export function idNumberValid(id: string): boolean {
  if (!/^\d{13}$/.test(id)) return false;
  // Luhn check on the first 12 digits against the 13th
  let sum = 0;
  for (let i = 0; i < 12; i++) {
    let digit = Number(id[i]);
    if (i % 2 === 1) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
  }
  const check = (10 - (sum % 10)) % 10;
  return check === Number(id[12]);
}
