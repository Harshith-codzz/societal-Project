-- Phase 3 Demo Data: Realistic sample dataset for presentations and testing
-- Run AFTER schema.sql and seed.sql:
--   mysql -u root -p gram_panchayat < database/demo.sql
-- All names, phone numbers, and descriptions below are FICTIONAL demo data.

USE gram_panchayat;

-- ---------- 1. Three Demo Volunteers in Different Villages (PIN for all: 1234) ----------
INSERT INTO volunteers (id, name, phone, village_id, pin_hash, is_active) VALUES
  (1, 'Demo Volunteer Kavitha (Gajanur)',   '9988776655',  1, '$2b$10$Y0ZOJiFYgSEJ.HO3OHhcjeHiavzlxYG0JACHcVPzzKrd.ky8sTVLm', 1),
  (2, 'Demo Volunteer Suresh (Holehonnur)', '9000000102',  6, '$2b$10$Y0ZOJiFYgSEJ.HO3OHhcjeHiavzlxYG0JACHcVPzzKrd.ky8sTVLm', 1),
  (3, 'Demo Volunteer Meena (Agumbe)',      '9000000103', 10, '$2b$10$Y0ZOJiFYgSEJ.HO3OHhcjeHiavzlxYG0JACHcVPzzKrd.ky8sTVLm', 1)
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  phone = VALUES(phone),
  village_id = VALUES(village_id),
  pin_hash = VALUES(pin_hash),
  is_active = VALUES(is_active);

-- ---------- 2. Twelve Demo Complaints Across Taluks, Categories & Statuses ----------
-- Includes: 3 submitted, 2 in_progress, 2 awaiting_verification (1 OVERDUE > 7 days),
--           3 resolved, 2 reopened.

INSERT INTO complaints (
  ticket_id, category, description, image_path, village_id,
  citizen_name, citizen_phone, status,
  created_at, fixed_at, verified_by, verification_photo, verification_remark, verified_at, reopen_count
) VALUES
  -- 1. Submitted (Shivamogga - Gajanur)
  ('GP-DM0001', 'water',
   'Public borewell handpump near the primary school is loose and leaking water.',
   NULL, 1, 'Demo Citizen Arun', '9000000001', 'submitted',
   NOW() - INTERVAL 1 DAY, NULL, NULL, NULL, NULL, NULL, 0),

  -- 2. Submitted (Sagara - Anandapuram)
  ('GP-DM0002', 'roads',
   'Heavy rain washed out the gravel edge on the main bus-stop approach road.',
   NULL, 19, 'Demo Citizen Bhavya', '9000000002', 'submitted',
   NOW() - INTERVAL 2 DAY, NULL, NULL, NULL, NULL, NULL, 0),

  -- 3. Submitted (Shikaripura - Shiralakoppa)
  ('GP-DM0003', 'other',
   'Notice board glass at the gram panchayat library corner is cracked.',
   NULL, 28, 'Demo Citizen Chetan', '9000000003', 'submitted',
   NOW() - INTERVAL 12 HOUR, NULL, NULL, NULL, NULL, NULL, 0),

  -- 4. In Progress (Bhadravathi - Holehonnur)
  ('GP-DM0004', 'electricity',
   'Three LED streetlights on Temple Street have not turned on for four nights.',
   NULL, 6, 'Demo Citizen Deepa', '9000000004', 'in_progress',
   NOW() - INTERVAL 3 DAY, NULL, NULL, NULL, NULL, NULL, 0),

  -- 5. In Progress (Sorab - Anavatti)
  ('GP-DM0005', 'sanitation',
   'Open storm-water drain near the weekly market needs silt removal.',
   NULL, 24, 'Demo Citizen Eshwar', '9000000005', 'in_progress',
   NOW() - INTERVAL 4 DAY, NULL, NULL, NULL, NULL, NULL, 0),

  -- 6. Awaiting Verification - recent (Shivamogga - Gajanur)
  ('GP-DM0006', 'water',
   'Overhead tank valve near Ward 2 was dripping continuously.',
   NULL, 1, 'Demo Citizen Farida', '9000000006', 'awaiting_verification',
   NOW() - INTERVAL 3 DAY, NOW() - INTERVAL 1 DAY, NULL, NULL, NULL, NULL, 0),

  -- 7. Awaiting Verification - OVERDUE (> 7 days since fixed_at) (Thirthahalli - Agumbe)
  ('GP-DM0007', 'roads',
   'Culvert slab near the forest check-post road had a deep pothole.',
   NULL, 10, 'Demo Citizen Ganesh', '9000000007', 'awaiting_verification',
   NOW() - INTERVAL 12 DAY, NOW() - INTERVAL 10 DAY, NULL, NULL, NULL, NULL, 0),

  -- 8. Resolved (Shivamogga - Gajanur)
  ('GP-DM0008', 'sanitation',
   'Garbage collection bin near the dairy booth was overflowing.',
   NULL, 1, 'Demo Citizen Hema', '9000000008', 'resolved',
   NOW() - INTERVAL 8 DAY, NOW() - INTERVAL 6 DAY, 1, NULL,
   'Verified on site: bin cleared and area swept clean.', NOW() - INTERVAL 5 DAY, 0),

  -- 9. Resolved (Bhadravathi - Holehonnur)
  ('GP-DM0009', 'water',
   'Pipeline joint leak near the community hall wasted drinking water.',
   NULL, 6, 'Demo Citizen Irfan', '9000000009', 'resolved',
   NOW() - INTERVAL 9 DAY, NOW() - INTERVAL 7 DAY, 2, NULL,
   'Confirmed no leakage after pressure test.', NOW() - INTERVAL 6 DAY, 0),

  -- 10. Resolved (Thirthahalli - Agumbe)
  ('GP-DM0010', 'electricity',
   'Solar pole battery near Anganwadi centre was dead.',
   NULL, 10, 'Demo Citizen Jaya', '9000000010', 'resolved',
   NOW() - INTERVAL 10 DAY, NOW() - INTERVAL 8 DAY, 3, NULL,
   'Light turns on properly at dusk; battery replaced.', NOW() - INTERVAL 7 DAY, 0),

  -- 11. Reopened (reopen_count = 1) (Shivamogga - Gajanur)
  ('GP-DM0011', 'roads',
   'Pothole patching at the school crossroad washed away after rain.',
   NULL, 1, 'Demo Citizen Kiran', '9000000011', 'reopened',
   NOW() - INTERVAL 6 DAY, NOW() - INTERVAL 3 DAY, 1, NULL,
   'Patching is still loose and crumbling on the left side.', NOW() - INTERVAL 2 DAY, 1),

  -- 12. Reopened (reopen_count = 2) (Bhadravathi - Holehonnur)
  ('GP-DM0012', 'sanitation',
   'Blocked drainage grating near the bus stand causes waterlogging.',
   NULL, 6, 'Demo Citizen Latha', '9000000012', 'reopened',
   NOW() - INTERVAL 11 DAY, NOW() - INTERVAL 4 DAY, 2, NULL,
   'Water still stagnating near the grating after cleaning.', NOW() - INTERVAL 3 DAY, 2)
ON DUPLICATE KEY UPDATE
  status = VALUES(status),
  fixed_at = VALUES(fixed_at),
  verified_by = VALUES(verified_by),
  verification_remark = VALUES(verification_remark),
  verified_at = VALUES(verified_at),
  reopen_count = VALUES(reopen_count);

-- ---------- 3. Complete Timeline Rows for All 12 Demo Tickets ----------
DELETE FROM complaint_history
WHERE complaint_id IN (SELECT id FROM complaints WHERE ticket_id LIKE 'GP-DM%');

-- GP-DM0001..0003: submitted
INSERT INTO complaint_history (complaint_id, status, remark, actor_role, actor_id, created_at)
SELECT id, 'submitted', NULL, 'citizen', NULL, created_at
FROM complaints WHERE ticket_id IN ('GP-DM0001', 'GP-DM0002', 'GP-DM0003');

-- GP-DM0004..0005: submitted -> in_progress
INSERT INTO complaint_history (complaint_id, status, remark, actor_role, actor_id, created_at)
SELECT id, 'submitted', NULL, 'citizen', NULL, created_at
FROM complaints WHERE ticket_id IN ('GP-DM0004', 'GP-DM0005');

INSERT INTO complaint_history (complaint_id, status, remark, actor_role, actor_id, created_at)
SELECT id, 'in_progress', 'Assigned to panchayat field technician.', 'admin', 1, created_at + INTERVAL 6 HOUR
FROM complaints WHERE ticket_id IN ('GP-DM0004', 'GP-DM0005');

-- GP-DM0006..0007: submitted -> in_progress -> awaiting_verification
INSERT INTO complaint_history (complaint_id, status, remark, actor_role, actor_id, created_at)
SELECT id, 'submitted', NULL, 'citizen', NULL, created_at
FROM complaints WHERE ticket_id IN ('GP-DM0006', 'GP-DM0007');

INSERT INTO complaint_history (complaint_id, status, remark, actor_role, actor_id, created_at)
SELECT id, 'in_progress', 'Work crew dispatched to site.', 'admin', 1, created_at + INTERVAL 12 HOUR
FROM complaints WHERE ticket_id IN ('GP-DM0006', 'GP-DM0007');

INSERT INTO complaint_history (complaint_id, status, remark, actor_role, actor_id, created_at)
SELECT id, 'awaiting_verification', 'Repair completed; awaiting volunteer verification.', 'admin', 1, fixed_at
FROM complaints WHERE ticket_id IN ('GP-DM0006', 'GP-DM0007');

-- GP-DM0008..0010: submitted -> in_progress -> awaiting_verification -> resolved
INSERT INTO complaint_history (complaint_id, status, remark, actor_role, actor_id, created_at)
SELECT id, 'submitted', NULL, 'citizen', NULL, created_at
FROM complaints WHERE ticket_id IN ('GP-DM0008', 'GP-DM0009', 'GP-DM0010');

INSERT INTO complaint_history (complaint_id, status, remark, actor_role, actor_id, created_at)
SELECT id, 'in_progress', 'Maintenance team started work.', 'admin', 1, created_at + INTERVAL 1 DAY
FROM complaints WHERE ticket_id IN ('GP-DM0008', 'GP-DM0009', 'GP-DM0010');

INSERT INTO complaint_history (complaint_id, status, remark, actor_role, actor_id, created_at)
SELECT id, 'awaiting_verification', 'Work marked fixed by panchayat office.', 'admin', 1, fixed_at
FROM complaints WHERE ticket_id IN ('GP-DM0008', 'GP-DM0009', 'GP-DM0010');

INSERT INTO complaint_history (complaint_id, status, remark, actor_role, actor_id, created_at)
SELECT id, 'resolved', verification_remark, 'volunteer', verified_by, verified_at
FROM complaints WHERE ticket_id IN ('GP-DM0008', 'GP-DM0009', 'GP-DM0010');

-- GP-DM0011: submitted -> in_progress -> awaiting_verification -> reopened
INSERT INTO complaint_history (complaint_id, status, remark, actor_role, actor_id, created_at)
SELECT id, 'submitted', NULL, 'citizen', NULL, created_at
FROM complaints WHERE ticket_id = 'GP-DM0011';

INSERT INTO complaint_history (complaint_id, status, remark, actor_role, actor_id, created_at)
SELECT id, 'in_progress', 'Patching crew assigned.', 'admin', 1, created_at + INTERVAL 1 DAY
FROM complaints WHERE ticket_id = 'GP-DM0011';

INSERT INTO complaint_history (complaint_id, status, remark, actor_role, actor_id, created_at)
SELECT id, 'awaiting_verification', 'Cold-mix asphalt applied.', 'admin', 1, fixed_at
FROM complaints WHERE ticket_id = 'GP-DM0011';

INSERT INTO complaint_history (complaint_id, status, remark, actor_role, actor_id, created_at)
SELECT id, 'reopened', verification_remark, 'volunteer', verified_by, verified_at
FROM complaints WHERE ticket_id = 'GP-DM0011';

-- GP-DM0012: 2nd reopen cycle
INSERT INTO complaint_history (complaint_id, status, remark, actor_role, actor_id, created_at)
SELECT id, 'submitted', NULL, 'citizen', NULL, created_at
FROM complaints WHERE ticket_id = 'GP-DM0012';

INSERT INTO complaint_history (complaint_id, status, remark, actor_role, actor_id, created_at)
SELECT id, 'in_progress', 'First drain clearing attempt.', 'admin', 1, created_at + INTERVAL 1 DAY
FROM complaints WHERE ticket_id = 'GP-DM0012';

INSERT INTO complaint_history (complaint_id, status, remark, actor_role, actor_id, created_at)
SELECT id, 'awaiting_verification', 'Grating cleared.', 'admin', 1, created_at + INTERVAL 3 DAY
FROM complaints WHERE ticket_id = 'GP-DM0012';

INSERT INTO complaint_history (complaint_id, status, remark, actor_role, actor_id, created_at)
SELECT id, 'reopened', 'Drain still blocked downstream.', 'volunteer', 2, created_at + INTERVAL 4 DAY
FROM complaints WHERE ticket_id = 'GP-DM0012';

INSERT INTO complaint_history (complaint_id, status, remark, actor_role, actor_id, created_at)
SELECT id, 'in_progress', 'Second clearing with jetting pipe.', 'admin', 1, created_at + INTERVAL 6 DAY
FROM complaints WHERE ticket_id = 'GP-DM0012';

INSERT INTO complaint_history (complaint_id, status, remark, actor_role, actor_id, created_at)
SELECT id, 'awaiting_verification', 'Downstream outlet flushed.', 'admin', 1, fixed_at
FROM complaints WHERE ticket_id = 'GP-DM0012';

INSERT INTO complaint_history (complaint_id, status, remark, actor_role, actor_id, created_at)
SELECT id, 'reopened', verification_remark, 'volunteer', verified_by, verified_at
FROM complaints WHERE ticket_id = 'GP-DM0012';
