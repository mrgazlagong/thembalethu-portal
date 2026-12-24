/*
# Phase 2 - payment methods and multi-month payment groups

1. Modified Tables
- `payments`
  - New column `group_id` (uuid, nullable): links payment rows recorded together in one transaction. Recording 5 months of cover at once creates 5 rows sharing one group_id, so history can show "Jan 2026 - May 2026 (5 months) - R600 - Paid" as one entry. Single payments leave it null.
  - The `method` check constraint now allows the company's real payment methods: 'cash', 'card', 'voucher', 'once_off' (Cash / Card / Voucher / Once-off). The old values ('eft', 'stop_order') were never used by the app.

2. Security
- No changes: the existing RLS policies and grants on `payments` already cover the new column and the inserts the app performs.
*/

ALTER TABLE payments DROP CONSTRAINT IF EXISTS payments_method_check;
ALTER TABLE payments ADD CONSTRAINT payments_method_check CHECK (method IN ('cash', 'card', 'voucher', 'once_off'));

ALTER TABLE payments ADD COLUMN IF NOT EXISTS group_id uuid;

CREATE INDEX IF NOT EXISTS idx_payments_group ON payments(group_id);