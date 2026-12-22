# Gram Panchayat Grievance & Information Portal (Shivamogga District)

A full-stack web portal where villagers of Shivamogga district, Karnataka can report local problems, track them with a random Ticket ID, read local news and success stories, and explore a taluk/village map. Complaints are managed by the panchayat office (Admin) and independently verified on-site by a local **Volunteer** with photo proof before closure.

---

## Features

- **M1 — Location Hierarchy:** Cascading District → Taluk (7 taluks of Shivamogga) → Gram Panchayat → Village dropdowns with Kannada and Hindi names.
- **M2 — Complaint Submission:** Mobile-friendly form with category cards, optional JPG/PNG photo upload (max 5 MB), and random `GP-XXXXXX` Ticket ID generation.
- **M3 — Public Ticket Tracking:** Track status and full timeline by Ticket ID without login; citizen name and phone are never exposed publicly.
- **M4 — Admin Panel:** Role-protected dashboard to filter/search tickets, update status (`Submitted → In Progress → Awaiting Verification`), flag overdue verifications (> 7 days), and manage volunteers, news, and stories. Admins cannot mark tickets `Resolved`.
- **M5 — Volunteer Verification:** Volunteers log in with phone + PIN, see `Awaiting Verification` tickets for their own village (excluding tickets filed with their own phone), and submit **Fixed** (`Resolved`) or **Not Fixed** (`Reopened`, increments `reopen_count`) with a required site photo.
- **M6 — Dashboard:** Public overview counts by status, total villages, and 10 most recent complaints.
- **M7 — News & Discovery:** District, taluk, gram, and village-level news with level tabs and village-first ordering.
- **M8 — Success Stories & Achievements:** Filterable cards with one featured banner item and admin CRUD + delete confirmation.
- **M9 — Shivamogga District Map:** Leaflet + OpenStreetMap map with taluk polygons (`client/data/taluks.geojson` — simplified placeholders; see `client/data/README.md`), hover tooltips, zoom-in village pins, and taluk summary counts.
- **M10 — Language Switcher:** Full UI translation in **English**, **ಕನ್ನಡ (Kannada)**, and **हिन्दी (Hindi)** persisted in `localStorage`.
- **M11 — Voice Complaint Input:** Web Speech API microphone button (`en-IN`, `kn-IN`, `hi-IN`) on the complaint description field, hidden automatically if unsupported.

---

## Tech Stack

- **Front end:** HTML5, CSS3, Vanilla JavaScript (ES modules), Leaflet + OpenStreetMap
- **Back end:** Node.js + Express, `bcrypt`, `jsonwebtoken`, `multer`, `helmet`, `express-rate-limit`
- **Database:** MySQL 8 (`utf8mb4`)

---

## Setup Instructions

### 1. Prerequisites
- **Node.js** (v18+ or LTS)
- **MySQL 8** running locally

### 2. Install Dependencies & Configure Environment
```bash
npm install
cp .env.example .env
```
Edit `.env` and set your MySQL credentials and a strong `JWT_SECRET`:
```env
PORT=3000
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=gram_panchayat
JWT_SECRET=replace-with-a-long-random-secret
UPLOAD_MAX_MB=5
```

### 3. Initialize Database, Seed Data & Demo Data
Run the built-in initialization script (runs `database/schema.sql` and `database/seed.sql` to create the `gram_panchayat` database, 7 taluks, 14 gram panchayats, 31 villages, admin, volunteer, news, and stories):
```bash
npm run db:init
```
Or run the SQL files manually in MySQL:
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p gram_panchayat < database/seed.sql
```
Then load the Phase 3 demo dataset (12 tickets across all statuses including 2 reopened and 1 overdue verification, 3 volunteers in different villages, and complete timelines):
```bash
mysql -u root -p gram_panchayat < database/demo.sql
```

*(Optional)* To create a custom admin account, generate a bcrypt hash with Node and insert into `admins`:
```bash
node -e "console.log(require('bcrypt').hashSync('your-password', 10))"
```

### 4. Start the Server
```bash
npm start
```
Open `http://localhost:3000` in your browser.

---

## Demo Login Credentials (Fictional)

| Role | Login Page | Credentials | Notes |
|---|---|---|---|
| **Admin** | `/login.html` (Admin tab) | Username: `admin` / Password: `admin123` | Change before any real deployment |
| **Volunteer 1 (Gajanur)** | `/login.html` (Volunteer tab) | Phone: `9988776655` / PIN: `1234` | Village ID `1` |
| **Volunteer 2 (Holehonnur)** | `/login.html` (Volunteer tab) | Phone: `9000000102` / PIN: `1234` | Village ID `6` |
| **Volunteer 3 (Agumbe)** | `/login.html` (Volunteer tab) | Phone: `9000000103` / PIN: `1234` | Village ID `10` |

---

## Verification & Demo Walkthrough

- **Check locale completeness (`en`, `kn`, `hi`):**
  ```bash
  npm run check:locales
  ```
- **End-to-end demo script:** Follow [docs/demo-script.md](docs/demo-script.md) for a step-by-step live demo covering complaint submission, tracking, admin workflow, volunteer Fixed/Not-Fixed verification, news, stories, map, and language switching.
