# Project memory

## Product intent & audience

- Thembalethu funeral-cover admin app (internal staff-facing) on Supabase: staff, members, policies, claims, payments.
- Real data only — never seed or display fake records; empty tables show 0.
- User previously assumed "policies" and "claims" tables; these now exist as dedicated tables alongside members/dependants/payments.

## Brand personality & voice

- Trustworthy, straightforward financial-services tone; emphasize transparency (real counts, no fake data).

## Visual design & UX direction

- Dashboard overview is the primary screen; stat-card layout for at-a-glance metrics.
- Key cards: Total Members, Dependants On Cover, Payments Recorded, Collected This Month, Paid Up, Missed Payments — live from Supabase.
- User explicitly asked not to change the existing design; keep current colors/layout intact.

## Decisions, constraints & rationale

- Schema now: profiles (staff), plans, members, dependants (sub_members), payments, plus new **policies** (policy number, monthly premium, status) and **claims** (claimant/deceased details, amounts, approval status). All include the user's requested fields (id, name, email, phone, id_number, status, created_at) where applicable; email added to members, phone to staff.
- Existing tables were not rebuilt — no data loss.
- Admin staff user created via temporary edge function (service-role credentials, function deleted after one run). Account email: clintdatrader@icloud.com. Temporary password was used at creation — user was told to change it immediately; never store or restate passwords in memory or app.
- Policies/claims tables exist and are secure but no UI screens read from them yet; offered to add Policies and Claims pages.

## Open questions & assumptions

- Should a Policies page and a Claims page be added to the app? Awaiting user go-ahead.
- Has the user changed the temporary admin password yet?
- Assumed Plan A–D auto-seed from migrations is desired (app-structure seed data, not fake business records).