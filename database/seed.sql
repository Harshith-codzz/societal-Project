-- Phase 0 + M1 Seed Data: Shivamogga District, 7 Taluks, Demo Grams and Villages
-- NOTE: The gram panchayats, villages, and latitude/longitude coordinates below
-- are DEMO VALUES for development and testing. Verify them before the final presentation.

USE gram_panchayat;

-- 1. District
INSERT INTO districts (id, name, name_kn, name_hi)
VALUES (1, 'Shivamogga', 'ಶಿವಮೊಗ್ಗ', 'शिवमोग्गा')
ON DUPLICATE KEY UPDATE
  name_kn = VALUES(name_kn),
  name_hi = VALUES(name_hi);

-- 2. Seven Taluks of Shivamogga
INSERT INTO taluks (id, district_id, name, name_kn, name_hi, geojson_key) VALUES
  (1, 1, 'Shivamogga',   'ಶಿವಮೊಗ್ಗ',   'शिवमोग्गा',   'shivamogga'),
  (2, 1, 'Bhadravathi',  'ಭದ್ರಾವತಿ',  'भद्रावती',    'bhadravathi'),
  (3, 1, 'Thirthahalli', 'ತೀರ್ಥಹಳ್ಳಿ', 'तीर्थहल्ली',  'thirthahalli'),
  (4, 1, 'Hosanagara',   'ಹೊಸನಗರ',    'होसनगर',      'hosanagara'),
  (5, 1, 'Sagara',       'ಸಾಗರ',       'सागर',        'sagara'),
  (6, 1, 'Sorab',        'ಸೊರಬ',       'सोरब',        'sorab'),
  (7, 1, 'Shikaripura',  'ಶಿಕಾರಿಪುರ', 'शिकारीपुरा',  'shikaripura')
ON DUPLICATE KEY UPDATE
  name_kn = VALUES(name_kn),
  name_hi = VALUES(name_hi);

-- 3. Demo Gram Panchayats (2 per taluk = 14 total)
-- name_kn and name_hi are left NULL until verified
INSERT INTO grams (id, taluk_id, name, name_kn, name_hi) VALUES
  -- Shivamogga (1)
  (1,  1, 'Gajanur',      NULL, NULL),
  (2,  1, 'Kumsi',        NULL, NULL),
  -- Bhadravathi (2)
  (3,  2, 'Holehonnur',   NULL, NULL),
  (4,  2, 'Kudligere',    NULL, NULL),
  -- Thirthahalli (3)
  (5,  3, 'Agumbe',       NULL, NULL),
  (6,  3, 'Konandur',     NULL, NULL),
  -- Hosanagara (4)
  (7,  4, 'Ripponpet',    NULL, NULL),
  (8,  4, 'Nagara',       NULL, NULL),
  -- Sagara (5)
  (9,  5, 'Anandapuram',  NULL, NULL),
  (10, 5, 'Jog-Kargal',   NULL, NULL),
  -- Sorab (6)
  (11, 6, 'Anavatti',     NULL, NULL),
  (12, 6, 'Jade',         NULL, NULL),
  -- Shikaripura (7)
  (13, 7, 'Shiralakoppa', NULL, NULL),
  (14, 7, 'Issur',        NULL, NULL)
ON DUPLICATE KEY UPDATE
  name = VALUES(name);

-- 4. Demo Villages (2 to 3 per gram = 30 total, with approximate coordinates)
INSERT INTO villages (id, gram_id, name, name_kn, name_hi, latitude, longitude) VALUES
  -- Gajanur GP (1)
  (1,  1, 'Gajanur',       NULL, NULL, 13.848500, 75.524500),
  (2,  1, 'Sakrebailu',    NULL, NULL, 13.835000, 75.505000),
  (3,  1, 'Veerapura',     NULL, NULL, 13.860000, 75.540000),
  -- Kumsi GP (2)
  (4,  2, 'Kumsi',         NULL, NULL, 14.060000, 75.405000),
  (5,  2, 'Choradi',       NULL, NULL, 14.045000, 75.430000),
  -- Holehonnur GP (3)
  (6,  3, 'Holehonnur',    NULL, NULL, 13.987000, 75.675000),
  (7,  3, 'Aralihalli',    NULL, NULL, 13.965000, 75.690000),
  -- Kudligere GP (4)
  (8,  4, 'Kudligere',     NULL, NULL, 13.790000, 75.750000),
  (9,  4, 'Singanamane',   NULL, NULL, 13.750000, 75.720000),
  -- Agumbe GP (5)
  (10, 5, 'Agumbe',        NULL, NULL, 13.508500, 75.095500),
  (11, 5, 'Guddekeri',     NULL, NULL, 13.530000, 75.140000),
  (12, 5, 'Megaravalli',   NULL, NULL, 13.565000, 75.185000),
  -- Konandur GP (6)
  (13, 6, 'Konandur',      NULL, NULL, 13.745000, 75.215000),
  (14, 6, 'Araga',         NULL, NULL, 13.720000, 75.245000),
  -- Ripponpet GP (7)
  (15, 7, 'Ripponpet',     NULL, NULL, 13.988000, 75.252000),
  (16, 7, 'Arasalu',       NULL, NULL, 14.015000, 75.310000),
  -- Nagara GP (8)
  (17, 8, 'Nagara',        NULL, NULL, 13.822000, 75.033000),
  (18, 8, 'Humcha',        NULL, NULL, 13.845000, 75.165000),
  -- Anandapuram GP (9)
  (19, 9, 'Anandapuram',   NULL, NULL, 14.076000, 75.197000),
  (20, 9, 'Dasanagadde',   NULL, NULL, 14.095000, 75.170000),
  -- Jog-Kargal GP (10)
  (21, 10, 'Kargal',       NULL, NULL, 14.222000, 74.828000),
  (22, 10, 'Talaguppa',    NULL, NULL, 14.205000, 74.915000),
  (23, 10, 'Jog Falls',    NULL, NULL, 14.229000, 74.812000),
  -- Anavatti GP (11)
  (24, 11, 'Anavatti',     NULL, NULL, 14.565000, 75.148000),
  (25, 11, 'Kuppagadde',   NULL, NULL, 14.520000, 75.120000),
  -- Jade GP (12)
  (26, 12, 'Jade',         NULL, NULL, 14.505000, 75.055000),
  (27, 12, 'Chandragutti', NULL, NULL, 14.438000, 74.955000),
  -- Shiralakoppa GP (13)
  (28, 13, 'Shiralakoppa', NULL, NULL, 14.380000, 75.248000),
  (29, 13, 'Togarsi',      NULL, NULL, 14.415000, 75.280000),
  -- Issur GP (14)
  (30, 14, 'Issur',        NULL, NULL, 14.215000, 75.325000),
  (31, 14, 'Ambligola',    NULL, NULL, 14.185000, 75.300000)
ON DUPLICATE KEY UPDATE
  latitude = VALUES(latitude),
  longitude = VALUES(longitude);

-- 5. Demo Admin user (username: admin, password: admin123)
-- Change this password before any real deployment.
INSERT INTO admins (id, username, password_hash)
VALUES (1, 'admin', '$2b$10$ASdzYkGHxquZ483KLspJ5OaWqnuvjninvwO8FtpRw3w.wGHqRyJ4S')
ON DUPLICATE KEY UPDATE
  password_hash = VALUES(password_hash);

-- 6. Demo Volunteer (phone: 9988776655, PIN: 1234, village: Gajanur id=1)
INSERT INTO volunteers (id, name, phone, village_id, pin_hash, is_active)
VALUES (1, 'Asha Worker Kavitha', '9988776655', 1, '$2b$10$Y0ZOJiFYgSEJ.HO3OHhcjeHiavzlxYG0JACHcVPzzKrd.ky8sTVLm', 1)
ON DUPLICATE KEY UPDATE
  pin_hash = VALUES(pin_hash),
  is_active = VALUES(is_active);

-- 7. Demo News (M7) at every level: district, taluk, gram, village
INSERT INTO news (id, title, content, level, district_id, taluk_id, gram_id, village_id, published_at, created_by) VALUES
  (1, 'Shivamogga District Swachhata Drive This Sunday',
   'All gram panchayats across Shivamogga district will conduct a coordinated clean-up and plastic collection drive this Sunday from 7:00 AM to 11:00 AM.',
   'district', 1, NULL, NULL, NULL, '2026-12-18 09:00:00', 1),
  (2, 'Shivamogga Taluk Rural Water Quality Testing Camp',
   'Free drinking water testing kits and technician support will be available at the Shivamogga Taluk Panchayat office all week.',
   'taluk', NULL, 1, NULL, NULL, '2026-12-17 10:30:00', 1),
  (3, 'Gajanur Gram Panchayat Solar Streetlight Maintenance',
   'Technicians will inspect and replace faulty solar streetlight batteries across Gajanur GP wards between Monday and Wednesday.',
   'gram', NULL, NULL, 1, NULL, '2026-12-16 14:00:00', 1),
  (4, 'Gajanur Village Overhead Tank Cleaning Notice',
   'The main overhead water tank in Gajanur village will be cleaned on Saturday morning. Water supply will resume by 2:00 PM.',
   'village', NULL, NULL, NULL, 1, '2026-12-19 08:00:00', 1),
  (5, 'Thirthahalli Taluk Monsoon Road Repair Schedule',
   'Priority pothole patching and drainage clearing will begin on rural link roads in Thirthahalli taluk next week.',
   'taluk', NULL, 3, NULL, NULL, '2026-12-15 11:00:00', 1)
ON DUPLICATE KEY UPDATE
  title = VALUES(title),
  content = VALUES(content);

-- 8. Demo Success Stories & Achievements (M8) - 5 items, 1 featured
INSERT INTO stories (id, type, title, person_name, village_id, description, scheme, photo_path, story_date, is_featured, created_by) VALUES
  (1, 'story', 'Solar-Powered Drip Irrigation Doubles Farm Yield',
   'Manjunath Gowda', 1,
   'With support from the gram panchayat and state subsidy, Manjunath installed a solar pump and drip irrigation system on his 3-acre plot in Gajanur, cutting water use in half.',
   'PM-KUSUM / Krishi Bhagya', NULL, '2026-12-10', 1, 1),
  (2, 'achievement', '100% Household Tap Water Coverage Achieved',
   'Gajanur Gram Panchayat Team', 1,
   'Every household in Gajanur village now has a working tap connection with regular chlorination and weekly water quality checks.',
   'Jal Jeevan Mission', NULL, '2026-12-05', 0, 1),
  (3, 'story', 'Women Self-Help Group Launches Millet Processing Unit',
   'Lakshmi SHG', 6,
   'Twelve women in Holehonnur started a ragi and millets flour unit that now supplies local schools and nearby markets.',
   'NRLM / Sanjeevini', NULL, '2026-11-28', 0, 1),
  (4, 'achievement', 'Zero-Waste School Campus Model',
   'Government High School Agumbe', 10,
   'Students and teachers set up wet-waste composting pits and rainwater harvesting, turning the campus into a green model for the taluk.',
   'Swachh Bharat Mission (G)', NULL, '2026-11-20', 0, 1),
  (5, 'story', 'Youth Volunteers Restore Village Check Dam Before Summer',
   'Sagara Youth Collective', 19,
   'Over 40 local youths desilted the Anandapuram check dam in two weekends, improving groundwater recharge for nearby borewells.',
   'MGNREGA Convergence', NULL, '2026-11-12', 0, 1)
ON DUPLICATE KEY UPDATE
  title = VALUES(title),
  is_featured = VALUES(is_featured);
