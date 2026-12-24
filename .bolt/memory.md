# Project memory

## Product intent & audience

- Funeral-cover admin app (internal staff-facing) built on Supabase: track members, their dependants on cover, payments, and plans.
- User expects real data only — explicit rule: never seed or display fake records; empty tables show 0.
- User initially assumed tables named "policies" and "claims"; actual schema uses members/dependants/payments. User has been informed; dedicated claims/policies tables are a possible follow-up if requested.

## Brand personality & voice

- Trustworthy, straightforward financial-services tone; emphasize transparency (e.g., "real counts, no fake data").

## Visual design & UX direction

- Dashboard overview is the primary screen; stat-card layout for at-a-glance metrics.
- Key cards: Total Members, Dependants On Cover, Payments Recorded, Collected This Month, Paid Up, Missed Payments — all read live from Supabase.

## Decisions, constraints & rationale

- Supabase project connection verified working; initial state was empty because both migration files existed but had never been applied — assistant applied them in order.
- Schema: staff profiles, plans, members, dependants, payments. Four funeral plans (Plan A–D) seeded automatically by migration design (this is app-structure seed data, not fake business records).
- Dashboard wired to live Supabase counts; TypeScript build passes.
- Current real counts: members 0, dependants 0, payments 0 — expected until real records exist.
- Authentication: sign-in requires a staff user; admin access via one of two designated admin emails (clintdatrader@icloud.com / clintdatrader@gmail.com). User must create the user + password in Supabase Auth dashboard — do not handle or store passwords in-app or in memory.

## Open questions & assumptions

- Does the user want dedicated "claims" and/or "policies" tables added, or are members/dependants/payments sufficient? Awaiting confirmation.
- Assumed designated admin emails are correct for sign-in.
- Assumed Plan A–D auto-seed is desired behavior (it came from the migrations).