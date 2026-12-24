/*
# Thembalethu v2 - core schema, security and seed data

1. New Tables
- `profiles` - staff/admin accounts: id (uuid, matches auth.users when linked), email (unique), full_name, role ('admin' or 'staff'), created_at
- `plans` - funeral plans: name, monthly_price (numeric), benefits (text array), waiting_period, cross_over_period
- `members` - main policy holders: full_name, phone, id_number, address, plan_id (FK plans), branch, status, join_date, created_at
- `sub_members` - dependants under a member: member_id (FK members), full_name, id_number, relationship, date_of_birth, created_at
- `payments` - member payments: member_id (FK members), amount, payment_date, for_month, method, notes, created_at

2. Security
- RLS enabled on all 5 tables.
- This is a staff sign-in app: all policies target `authenticated` only.
- profiles: authenticated can read all profiles and update only their own row.
- Business tables (plans, members, sub_members, payments): shared company data, all authenticated users get SELECT/INSERT/UPDATE/DELETE.
- Grants: only the privileges the app uses, granted to `authenticated` (and `service_role` for future edge functions).
- Trigger `handle_new_user` (SECURITY DEFINER): when a new auth user is created, a matching profile row is created automatically. If a pre-seeded profile row already exists for that email, it is linked to the new auth user id instead. Role defaults to 'admin' for the two owner emails, otherwise 'staff'.

3. Seed Data
- 4 exact plans: Plan A (R120), Plan B (R140), Plan C (R180), Plan D (R280), each with the company's 6 Months Waiting Period and 1 Month Cross Over Period.
- Profile rows for the two admin emails: clintdatrader@icloud.com and clintdatrader@gmail.com (role 'admin').
*/

CREATE TABLE IF NOT EXISTS profiles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  full_name text NOT NULL DEFAULT '',
  role text NOT NULL DEFAULT 'staff' CHECK (role IN ('admin', 'staff')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS plans (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text UNIQUE NOT NULL,
  monthly_price numeric NOT NULL,
  benefits text[] NOT NULL DEFAULT '{}',
  waiting_period text NOT NULL DEFAULT '6 Months Waiting Period',
  cross_over_period text NOT NULL DEFAULT '1 Month Cross Over Period',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  full_name text NOT NULL,
  phone text NOT NULL DEFAULT '',
  id_number text NOT NULL DEFAULT '',
  address text NOT NULL DEFAULT '',
  plan_id uuid REFERENCES plans(id),
  branch text NOT NULL DEFAULT '',
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'lapsed', 'waiting')),
  join_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS sub_members (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  id_number text NOT NULL DEFAULT '',
  relationship text NOT NULL DEFAULT '',
  date_of_birth date,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  amount numeric NOT NULL,
  payment_date date NOT NULL DEFAULT CURRENT_DATE,
  for_month text NOT NULL DEFAULT '',
  method text NOT NULL DEFAULT 'cash' CHECK (method IN ('cash', 'eft', 'stop_order')),
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_members_phone ON members(phone);
CREATE INDEX IF NOT EXISTS idx_members_plan ON members(plan_id);
CREATE INDEX IF NOT EXISTS idx_sub_members_member ON sub_members(member_id);
CREATE INDEX IF NOT EXISTS idx_payments_member ON payments(member_id);

ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE plans ENABLE ROW LEVEL SECURITY;
ALTER TABLE members ENABLE ROW LEVEL SECURITY;
ALTER TABLE sub_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON profiles, plans, members, sub_members, payments TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON profiles, plans, members, sub_members, payments TO service_role;

DROP POLICY IF EXISTS "Authenticated can read profiles" ON profiles;
CREATE POLICY "Authenticated can read profiles"
ON profiles FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
CREATE POLICY "Users can update own profile"
ON profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id)
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Authenticated read plans" ON plans;
CREATE POLICY "Authenticated read plans"
ON plans FOR SELECT
TO authenticated
USING (true);

DROP POLICY IF EXISTS "Authenticated manage members" ON members;
CREATE POLICY "Authenticated manage members"
ON members FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated manage sub_members" ON sub_members;
CREATE POLICY "Authenticated manage sub_members"
ON sub_members FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated manage payments" ON payments;
CREATE POLICY "Authenticated manage payments"
ON payments FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  admin_emails text[] := ARRAY['clintdatrader@icloud.com', 'clintdatrader@gmail.com'];
  new_role text;
BEGIN
  new_role := CASE WHEN lower(new.email) = ANY(admin_emails) THEN 'admin' ELSE 'staff' END;

  UPDATE profiles
  SET id = new.id,
      full_name = COALESCE(NULLIF(full_name, ''), COALESCE(new.raw_user_meta_data->>'full_name', '')),
      role = new_role
  WHERE lower(email) = lower(new.email);

  IF NOT FOUND THEN
    INSERT INTO profiles (id, email, full_name, role)
    VALUES (
      new.id,
      new.email,
      COALESCE(new.raw_user_meta_data->>'full_name', ''),
      new_role
    );
  END IF;

  RETURN new;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
AFTER INSERT ON auth.users
FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

REVOKE EXECUTE ON FUNCTION public.handle_new_user() FROM PUBLIC, anon;

INSERT INTO plans (name, monthly_price, benefits)
VALUES
  ('Plan A', 120, ARRAY['Casket', 'Storage', 'Tent', '50 Chairs', '2 Tables', 'Hearse', 'Programs']),
  ('Plan B', 140, ARRAY['Casket', 'Storage', 'Tent', '50 Chairs', '2 Tables', 'Hearse', 'Choose one Family Car OR cash back of R800', 'Programs']),
  ('Plan C', 180, ARRAY['Casket', 'Storage', 'Tent', '50 Chairs', '2 Tables', 'Hearse', 'Programs', '2 Family Cars']),
  ('Plan D', 280, ARRAY['Casket', 'Storage', 'Tent', '50 Chairs', '2 Tables', 'Hearse', '2 Family Cars & cash back of R2000 after funeral', 'Programs'])
ON CONFLICT (name) DO NOTHING;

INSERT INTO profiles (email, full_name, role)
VALUES
  ('clintdatrader@icloud.com', 'Clint', 'admin'),
  ('clintdatrader@gmail.com', 'Clint', 'admin')
ON CONFLICT (email) DO NOTHING;