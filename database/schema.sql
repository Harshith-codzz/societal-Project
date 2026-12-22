-- Gram Panchayat Grievance & Information Portal
-- Database Schema (MySQL 8, utf8mb4)

CREATE DATABASE IF NOT EXISTS gram_panchayat
  CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE gram_panchayat;

-- ---------- M1: Location hierarchy ----------
CREATE TABLE IF NOT EXISTS districts (
  id        TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name      VARCHAR(80) NOT NULL UNIQUE,
  name_kn   VARCHAR(120) NULL,
  name_hi   VARCHAR(120) NULL
);

CREATE TABLE IF NOT EXISTS taluks (
  id          SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  district_id TINYINT UNSIGNED NOT NULL,
  name        VARCHAR(80) NOT NULL,
  name_kn     VARCHAR(120) NULL,
  name_hi     VARCHAR(120) NULL,
  geojson_key VARCHAR(80) NOT NULL UNIQUE,   -- matches the feature property in the taluk GeoJSON file
  UNIQUE KEY uq_taluk (district_id, name),
  FOREIGN KEY (district_id) REFERENCES districts(id)
);

CREATE TABLE IF NOT EXISTS grams (
  id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  taluk_id SMALLINT UNSIGNED NOT NULL,
  name     VARCHAR(100) NOT NULL,
  name_kn  VARCHAR(150) NULL,
  name_hi  VARCHAR(150) NULL,
  UNIQUE KEY uq_gram (taluk_id, name),
  FOREIGN KEY (taluk_id) REFERENCES taluks(id)
);

CREATE TABLE IF NOT EXISTS villages (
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
CREATE TABLE IF NOT EXISTS admins (
  id            INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  username      VARCHAR(50) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,        -- bcrypt hash, never plain text
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- ---------- M5: Volunteers ----------
CREATE TABLE IF NOT EXISTS volunteers (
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
CREATE TABLE IF NOT EXISTS complaints (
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

CREATE TABLE IF NOT EXISTS complaint_history (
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
CREATE TABLE IF NOT EXISTS news (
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
  CONSTRAINT chk_news_place CHECK (
    (level = 'district' AND district_id IS NOT NULL) OR
    (level = 'taluk'    AND taluk_id    IS NOT NULL) OR
    (level = 'gram'     AND gram_id     IS NOT NULL) OR
    (level = 'village'  AND village_id  IS NOT NULL)
  )
);

-- ---------- M8: Success stories & achievements ----------
CREATE TABLE IF NOT EXISTS stories (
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
