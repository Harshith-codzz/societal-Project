# Database Schema: Gram Panchayat Portal

Design this first, before any feature code. Engine: **MySQL 8**, character set `utf8mb4` (needed for Kannada and Hindi text).

Related docs: `PRD.md`, `plan.md`, `tech-stack.md`

---

## 1. Entity Relationship Diagram

```mermaid
erDiagram
    districts ||--o{ taluks : has
    taluks ||--o{ grams : has
    grams ||--o{ villages : has
    villages ||--o{ complaints : "reported in"
    villages ||--o{ volunteers : "assigned to"
    villages ||--o{ stories : "about"
    volunteers ||--o{ complaints : verifies
    complaints ||--o{ complaint_history : "has timeline"
    admins ||--o{ news : posts
    admins ||--o{ stories : posts
    districts ||--o{ news : "level district"
    taluks ||--o{ news : "level taluk"
    grams ||--o{ news : "level gram"
    villages ||--o{ news : "level village"
```

## 2. Tables at a Glance

| Table | Purpose | Module |
|---|---|---|
| `districts` | Districts (only Shivamogga in v1) | M1 |
| `taluks` | 7 taluks, linked to GeoJSON polygons | M1, M9 |
| `grams` | Gram panchayats | M1 |
| `villages` | Villages with latitude and longitude | M1, M9 |
| `admins` | Panchayat office logins | M4 |
| `volunteers` | Village volunteers | M5 |
| `complaints` | Complaints and their current state | M2 to M6 |
| `complaint_history` | Status timeline per complaint | M3 |
| `news` | News by level | M7 |
| `stories` | Success stories and achievements | M8 |

## 3. SQL (DDL)

```sql
CREATE DATABASE IF NOT EXISTS gram_panchayat
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE gram_panchayat;

-- ---------- M1: Location hierarchy ----------
CREATE TABLE districts (
  id        TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name      VARCHAR(80) NOT NULL UNIQUE,
  name_kn   VARCHAR(120) NULL,
  name_hi   VARCHAR(120) NULL
);

CREATE TABLE taluks (
  id          SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  district_id TINYINT UNSIGNED NOT NULL,
  name        VARCHAR(80) NOT NULL,
  name_kn     VARCHAR(120) NULL,
  name_hi     VARCHAR(120) NULL,
  geojson_key VARCHAR(80) NOT NULL UNIQUE,   -- matches the feature property in the taluk GeoJSON file
  UNIQUE KEY uq_taluk (district_id, name),
  FOREIGN KEY (district_id) REFERENCES districts(id)
);

CREATE TABLE grams (
  id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  taluk_id SMALLINT UNSIGNED NOT NULL,
  name     VARCHAR(100) NOT NULL,
  name_kn  VARCHAR(150) NULL,
  name_hi  VARCHAR(150) NULL,
  UNIQUE KEY uq_gram (taluk_id, name),
  FOREIGN KEY (taluk_id) REFERENCES taluks(id)
);

CREATE TABLE villages (
  id        INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  gram_id   INT UNSIGNED NOT NULL,
  name      VARCHAR(100) NOT NULL,
  name_kn   VARCHAR(150) NULL,
  name_hi   VARCHAR(150) NULL,
  latitude  DECIMAL(9,6) NULL,                -- for map pins
  longitude DECIMAL(9,6) NULL,
  UNIQUE KEY uq_village (gram_id, name),
  FOREIGN KEY (gram_id) REFERENCES grams(id)
);

-- ---------- M4: Admin ----------
CREATE TABLE admins (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,        -- bcrypt hash, never plain text
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------- M5: Volunteers ----------
CREATE TABLE volunteers (
  id         INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(100) NOT NULL,
  phone      VARCHAR(15) NOT NULL UNIQUE,     -- login id, also used for the conflict-of-interest check
  village_id INT UNSIGNED NOT NULL,
  pin_hash   VARCHAR(255) NOT NULL,           -- bcrypt hash of the PIN
  is_active  TINYINT(1) NOT NULL DEFAULT 1,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (village_id) REFERENCES villages(id)
);

-- ---------- M2, M3, M4, M5, M6: Complaints ----------
CREATE TABLE complaints (
  id                   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  ticket_id            CHAR(9) NOT NULL UNIQUE,   -- e.g. GP-7K4M2Q (random, not sequential)
  category             ENUM('water','roads','electricity','sanitation','other') NOT NULL,
  description          TEXT NOT NULL,
  image_path           VARCHAR(255) NULL,
  village_id           INT UNSIGNED NOT NULL,
  citizen_name         VARCHAR(100) NOT NULL,
  citizen_phone        VARCHAR(15) NOT NULL,      -- admin-only visibility
  status               ENUM('submitted','in_progress','awaiting_verification','resolved','reopened')
                       NOT NULL DEFAULT 'submitted',
  created_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  fixed_at             DATETIME NULL,             -- when admin clicked Mark as Fixed
  verified_by          INT UNSIGNED NULL,         -- volunteer who verified
  verification_photo   VARCHAR(255) NULL,
  verification_remark  TEXT NULL,
  verified_at          DATETIME NULL,
  reopen_count         TINYINT UNSIGNED NOT NULL DEFAULT 0,
  INDEX idx_status (status),
  INDEX idx_village (village_id),
  INDEX idx_category (category),
  INDEX idx_created (created_at),
  FOREIGN KEY (village_id) REFERENCES villages(id),
  FOREIGN KEY (verified_by) REFERENCES volunteers(id)
);

CREATE TABLE complaint_history (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  complaint_id INT UNSIGNED NOT NULL,
  status       ENUM('submitted','in_progress','awaiting_verification','resolved','reopened') NOT NULL,
  remark       TEXT NULL,
  actor_role   ENUM('citizen','admin','volunteer','system') NOT NULL,
  actor_id     INT UNSIGNED NULL,                 -- admin id or volunteer id (null for citizen/system)
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_history_complaint (complaint_id, created_at),
  FOREIGN KEY (complaint_id) REFERENCES complaints(id) ON DELETE CASCADE
);

-- ---------- M7: News ----------
CREATE TABLE news (
  id           INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title        VARCHAR(200) NOT NULL,
  content      TEXT NOT NULL,
  level        ENUM('district','taluk','gram','village') NOT NULL,
  district_id  TINYINT UNSIGNED NULL,
  taluk_id     SMALLINT UNSIGNED NULL,
  gram_id      INT UNSIGNED NULL,
  village_id   INT UNSIGNED NULL,
  published_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_by   INT UNSIGNED NOT NULL,
  INDEX idx_news_level (level, published_at),
  FOREIGN KEY (district_id) REFERENCES districts(id),
  FOREIGN KEY (taluk_id)    REFERENCES taluks(id),
  FOREIGN KEY (gram_id)     REFERENCES grams(id),
  FOREIGN KEY (village_id)  REFERENCES villages(id),
  FOREIGN KEY (created_by)  REFERENCES admins(id),
  -- the place column matching the level must be filled
  CONSTRAINT chk_news_place CHECK (
    (level = 'district' AND district_id IS NOT NULL) OR
    (level = 'taluk'    AND taluk_id    IS NOT NULL) OR
    (level = 'gram'     AND gram_id     IS NOT NULL) OR
    (level = 'village'  AND village_id  IS NOT NULL)
  )
);

-- ---------- M8: Success stories & achievements ----------
CREATE TABLE stories (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  type        ENUM('story','achievement') NOT NULL,
  title       VARCHAR(200) NOT NULL,
  person_name VARCHAR(100) NOT NULL,
  village_id  INT UNSIGNED NOT NULL,
  description TEXT NOT NULL,
  scheme      VARCHAR(120) NULL,
  photo_path  VARCHAR(255) NULL,
  story_date  DATE NOT NULL,
  is_featured TINYINT(1) NOT NULL DEFAULT 0,
  created_by  INT UNSIGNED NOT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  INDEX idx_story_type (type, story_date),
  FOREIGN KEY (village_id) REFERENCES villages(id),
  FOREIGN KEY (created_by) REFERENCES admins(id)
);
```

## 4. Status Rules (enforced in application code)

| Current status | Allowed next status | Allowed role |
|---|---|---|
| submitted | in_progress | admin |
| in_progress | awaiting_verification | admin |
| awaiting_verification | resolved, reopened | volunteer only |
| reopened | in_progress | admin |

Every change inserts a row in `complaint_history`. On `reopened`, increment `reopen_count`. On `awaiting_verification`, set `fixed_at = NOW()`.

Other rules:
- A volunteer can only see and verify complaints where `complaints.village_id = volunteers.village_id`.
- A volunteer cannot verify a complaint where `citizen_phone = volunteers.phone`.
- `citizen_name` and `citizen_phone` are never returned by the public tracking API.
- Only one story may have `is_featured = 1` at a time (clear the others when setting a new one).

## 5. Key Queries

**Dashboard counts (M6)**
```sql
SELECT status, COUNT(*) AS total FROM complaints GROUP BY status;
SELECT COUNT(*) AS total_villages FROM villages;
```

**Overdue verification (M4)**
```sql
SELECT * FROM complaints
WHERE status = 'awaiting_verification'
  AND fixed_at < NOW() - INTERVAL 7 DAY;
```

**Volunteer's pending list (M5)**
```sql
SELECT c.* FROM complaints c
JOIN volunteers v ON v.village_id = c.village_id
WHERE v.id = ? AND c.status = 'awaiting_verification'
  AND c.citizen_phone <> v.phone;
```

**Map panel: counts for a taluk (M9)**
```sql
SELECT t.name,
       COUNT(DISTINCT g.id) AS gram_count,
       COUNT(DISTINCT v.id) AS village_count
FROM taluks t
LEFT JOIN grams g    ON g.taluk_id = t.id
LEFT JOIN villages v ON v.gram_id = g.id
WHERE t.id = ?
GROUP BY t.id;
```

**Village pins for a taluk (M9)**
```sql
SELECT v.id, v.name, v.latitude, v.longitude, g.name AS gram_name
FROM villages v JOIN grams g ON g.id = v.gram_id
WHERE g.taluk_id = ? AND v.latitude IS NOT NULL;
```

**News discovery for a chosen village, most local first (M7)**
```sql
SELECT n.*,
       CASE n.level WHEN 'village' THEN 1 WHEN 'gram' THEN 2
                    WHEN 'taluk' THEN 3 ELSE 4 END AS specificity
FROM news n
JOIN villages v ON v.id = ?
JOIN grams g    ON g.id = v.gram_id
JOIN taluks t   ON t.id = g.taluk_id
WHERE (n.level = 'village' AND n.village_id  = v.id)
   OR (n.level = 'gram'    AND n.gram_id     = g.id)
   OR (n.level = 'taluk'   AND n.taluk_id    = t.id)
   OR (n.level = 'district' AND n.district_id = t.district_id)
ORDER BY specificity, n.published_at DESC;
```

## 6. GeoJSON Link (M9)

The taluk boundary file (`taluks.geojson`) has one feature per taluk. Each feature has a property that equals `taluks.geojson_key`, for example `"key": "shivamogga"`. The map matches a clicked polygon to its database row using this key, then asks the API for the counts and pins.

## 7. Seed Data Needed Before Building Features

1. One row in `districts` (Shivamogga).
2. Seven rows in `taluks` with `geojson_key` values.
3. A set of demo gram panchayats and villages with coordinates (at least 2 to 3 villages per taluk for the demo).
4. One admin user (password stored as a bcrypt hash).
5. A few demo volunteers, news items and stories.

## 8. Notes and Future Changes

- Interface text is translated in the front end (JSON files). Place names have optional `name_kn` and `name_hi` columns, so the dropdowns and map can show them in the selected language.
- News and story text is stored once, as the admin typed it. Separate translations per language can be added later as extra columns or a translation table.
- Deleting a story is a permanent `DELETE`. If hide-and-restore is wanted later, add a `deleted_at` column.
