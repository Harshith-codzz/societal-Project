# End-to-End Demo Script: Gram Panchayat Portal

Use this script for live project demonstrations after loading `schema.sql`, `seed.sql`, and `demo.sql`.

---

## Demo Accounts (Fictional)
- **Admin:** `admin` / `admin123`
- **Volunteer (Gajanur, village_id = 1):** Phone `9988776655`, PIN `1234`
- **Volunteer (Holehonnur, village_id = 6):** Phone `9000000102`, PIN `1234`
- **Volunteer (Agumbe, village_id = 10):** Phone `9000000103`, PIN `1234`

---

## Part 1: Citizen Submits & Tracks a Complaint (Fixed Flow)
1. Open `http://localhost:3000/` (Home). Note the live **Complaints Overview** counts.
2. Click **Report a Problem** (`/report.html`).
3. Select **Shivamogga** → **Gajanur** → **Gajanur**.
4. Choose category **Water**.
5. Enter a description (or click the **Speak** microphone button in Chrome/Edge to dictate in English, Kannada, or Hindi).
6. Attach a sample JPG/PNG photo (< 5 MB).
7. Enter a demo name (e.g. `Demo Citizen Ravi`) and phone (`9880001122` — different from the volunteer's phone).
8. Click **Submit Complaint** → copy the generated Ticket ID (`GP-XXXXXX`).
9. Click **Track this ticket** → verify status is **Submitted**, timeline has 1 entry, and **no citizen name or phone** is shown.

## Part 2: Admin Updates Ticket to Awaiting Verification
1. Click **Login** (`/login.html`) and sign in as **Admin** (`admin` / `admin123`).
2. Verify the navbar now shows **Panchayat Office**, **My Panel**, and **Logout**.
3. Notice the pre-seeded **Overdue verification** badge on `GP-DM0007` and **Reopened** badges on `GP-DM0011` / `GP-DM0012`.
4. Search for the newly created Ticket ID (`GP-XXXXXX`), click **View**.
5. Click **Start Work** (moves status to **In Progress**) with a remark.
6. Click **Mark as Fixed** (moves status to **Awaiting Verification**). Note that the admin has no **Resolve** button.
7. Open `/track.html?id=GP-XXXXXX` in a new tab → verify the timeline now shows **Submitted → In Progress → Awaiting Verification**.
8. Click **Logout** in the navbar.

## Part 3: Volunteer Verifies "Fixed" → Resolved
1. On `/login.html`, switch to the **Volunteer** tab and sign in with `9988776655` / PIN `1234` (Gajanur).
2. On `/volunteer.html`, locate `GP-XXXXXX` in the pending list and click **Verify**.
3. Select **Fixed**, upload a site verification photo (JPG/PNG), add an optional remark, and submit.
4. Open `/track.html?id=GP-XXXXXX` → status is now **Resolved**, showing the **Verified by volunteer** box with the site photo, remark, and complete 4-step timeline.

## Part 4: Volunteer Verifies "Not Fixed" → Reopened
1. Click **Verify** on `GP-DM0006` (pre-seeded in Gajanur, `Awaiting Verification`).
2. Select **Not Fixed**, upload a site photo, enter a remark (e.g. `"Valve still dripping"`), and submit.
3. Log out and log back in as **Admin**.
4. Observe `GP-DM0006` now has the **Reopened** badge with reopen count `1`, and the admin can click **Start Work** again.

## Part 5: News, Stories, Map & Language Switcher
1. Open **News** (`/news.html`): test the **All / District / Taluk / Gram / Village** tabs and pick **Shivamogga → Gajanur → Gajanur** to see village-first ordering.
2. Open **Stories** (`/stories.html`): view the **Featured** banner, filter **All / Success Stories / Achievements**, and open a story modal.
3. Open **Map** (`/map.html`): hover over taluks (shows only taluk name), click **Shivamogga** (zooms in, shows village pins and counts panel), click a village pin, and click **Back to district**.
4. Use the navbar language dropdown to switch between **English**, **ಕನ್ನಡ**, and **हिन्दी** on any page and reload to confirm the language persists.
