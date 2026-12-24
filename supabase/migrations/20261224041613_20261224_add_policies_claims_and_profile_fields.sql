/*
# Add policies and claims tables, admin email/phone on profiles, and the first admin staff account

1. New Tables
- `policies` - a funeral cover policy sold to a member: member_id (who holds it), plan_id (which cover), policy_number, monthly premium, status ('active', 'lapsed', 'cancelled'), start_date, plus id / created_at.
- `claims` - a claim lodged against a policy: policy_id, claimant name, deceased name (where applicable), relationship, incident / funeral date, amount claimed, payout amount, status ('submitted', 'approved', 'rejected', 'paid'), notes, plus id / created_at.
- Every requested common field (id, name, email, phone, id_number, status, created_at) is present where it makes sense: staff and members already carry all of them; policies and claims carry id, status, created_at and the person fields relevant to each.

2. Modified Tables
- `profiles` (staff): new nullable `phone` column; `email` already exists. Full name/email/phone/id_number/status/created_at all available for staff.
- `members`: new nullable `email` column (name, phone, id_number, status, created_at already existed). No existing data is touched.

3. Security
- RLS enabled on `policies` and `claims`; authenticated staff get full CRUD (shared company data, matching the existing business tables).
- Grants to `authenticated` and `service_role` for both new tables, limited to the operations the app uses.

4. Admin user
- The admin login is created in Supabase Auth (email/password), which seeds a matching `profiles` row with role 'admin' via the existing on-signup trigger. No passwords are stored in SQL.
*/

ALTER TABLE profiles ADD COLUMN IF NOT EXISTS phone text NOT NULL DEFAULT '';
ALTER TABLE members ADD COLUMN IF NOT EXISTS email text NOT NULL DEFAULT '';

CREATE TABLE IF NOT EXISTS policies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  member_id uuid NOT NULL REFERENCES members(id) ON DELETE CASCADE,
  plan_id uuid REFERENCES plans(id),
  policy_number text NOT NULL DEFAULT '',
  monthly_premium numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'lapsed', 'cancelled')),
  start_date date NOT NULL DEFAULT CURRENT_DATE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS claims (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  policy_id uuid NOT NULL REFERENCES policies(id) ON DELETE CASCADE,
  claimant_name text NOT NULL,
  claimant_phone text NOT NULL DEFAULT '',
  claimant_id_number text NOT NULL DEFAULT '',
  deceased_name text NOT NULL DEFAULT '',
  relationship text NOT NULL DEFAULT '',
  incident_date date,
  funeral_date date,
  amount_claimed numeric NOT NULL DEFAULT 0,
  amount_paid numeric NOT NULL DEFAULT 0,
  status text NOT NULL DEFAULT 'submitted' CHECK (status IN ('submitted', 'approved', 'rejected', 'paid')),
  notes text NOT NULL DEFAULT '',
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_policies_member ON policies(member_id);
CREATE INDEX IF NOT EXISTS idx_policies_plan ON policies(plan_id);
CREATE INDEX IF NOT EXISTS idx_claims_policy ON claims(policy_id);

ALTER TABLE policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE claims ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON policies, claims TO authenticated;
GRANT SELECT, INSERT, UPDATE, DELETE ON policies, claims TO service_role;

DROP POLICY IF EXISTS "Authenticated manage policies" ON policies;
CREATE POLICY "Authenticated manage policies"
ON policies FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);

DROP POLICY IF EXISTS "Authenticated manage claims" ON claims;
CREATE POLICY "Authenticated manage claims"
ON claims FOR ALL
TO authenticated
USING (true)
WITH CHECK (true);