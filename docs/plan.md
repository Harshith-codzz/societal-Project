# Build Plan: Gram Panchayat Portal

**Approach:** the database schema is designed first (`schema.md`). Then **each feature is built and tested separately as its own module**, and only after it works on its own is it **added to the main app**. This keeps bugs small and lets you demo progress at every step.

Related docs: `PRD.md`, `schema.md`, `tech-stack.md`

---

## 1. Working Rules

1. **One module at a time.** Finish, test and merge it before starting the next.
2. **Backend first, then page.** For each module: create the API, test it in Postman, then build the page.
3. **Use seed data** so a module can be tested without other modules being finished.
4. **One Git branch per module** (`feature/m2-complaint-form`). Merge to `main` only when its checklist is done.
5. **Shared pieces** (navbar, `api.js`, `i18n.js`, role middleware) are created in Phase 0 and reused, not copied.
6. After every merge, re-run the smoke tests of earlier modules.

## 2. Phases Overview

| Phase | What happens |
|---|---|
| **0. Foundation** | Project setup, database from `schema.md`, shared layout |
| **1. Feature modules** | Build M1 to M11 separately, each in its own branch |
| **2. Integration** | Add modules to the main app one by one, connect navbar and roles |
| **3. Testing and polish** | End-to-end test, mobile check, demo data |

---

## 3. Phase 0: Foundation

**Tasks**
- Create the folder structure from `tech-stack.md`; initialize Git.
- Install the back-end libraries; set up `.env`.
- Run `schema.sql` to create all tables; run `seed.sql` for the district and taluks.
- Create the Express server with a health route and database connection test.
- Create the shared navbar (links and language dropdown placeholder), footer and base CSS.
- Create `api.js` (fetch helper) and the role middleware (admin, volunteer).

**Done when:** the server starts, connects to MySQL, and a blank page with the navbar loads.

---

## 4. Phase 1: Feature Modules (built separately)

Each module lists its dependencies, the API, the page, and a checklist.

### M1: Location data
- **Depends on:** Phase 0
- **Build:** seed taluks, demo grams and villages (with coordinates); API for cascading dropdowns.
- **API:** `GET /api/taluks`, `GET /api/taluks/:id/grams`, `GET /api/grams/:id/villages`
- **Test page:** a simple page with three linked dropdowns.
- **Done when:** choosing a taluk filters grams, and choosing a gram filters villages.

### M2: Complaint submission
- **Depends on:** M1
- **Build:** complaint form, photo upload, Ticket ID generation, first history row.
- **API:** `POST /api/complaints` (multipart)
- **Page:** `report.html`
- **Done when:** a valid form creates a `submitted` complaint and shows a Ticket ID; invalid input and wrong file types are rejected.

### M3: Ticket tracking
- **Depends on:** M2
- **Build:** public tracking by Ticket ID, timeline from `complaint_history`.
- **API:** `GET /api/track/:ticketId` (no name or phone in the response)
- **Page:** `track.html`
- **Done when:** a real Ticket ID shows its status and timeline; an unknown ID shows a friendly "not found" message.

### M4: Admin login and ticket management
- **Depends on:** M2
- **Build:** admin login, ticket list with filters and search, status update, remarks, **Mark as Fixed**, overdue flag.
- **API:** `POST /api/admin/login`, `GET /api/admin/complaints`, `PATCH /api/admin/complaints/:id/status`
- **Page:** `login.html`, `admin.html` (tickets tab)
- **Done when:** admin can move a ticket Submitted → In Progress → Awaiting Verification; admin can never set Resolved; every change adds a history row.

### M5: Volunteer login and verification
- **Depends on:** M4
- **Build:** admin adds volunteers; volunteer login (phone + PIN); list of Awaiting Verification tickets for their village; Fixed or Not fixed with photo and remark.
- **API:** `POST /api/volunteer/login`, `GET /api/volunteer/tickets`, `POST /api/volunteer/tickets/:id/verify`, admin volunteer CRUD
- **Page:** `volunteer.html`, admin "Volunteers" tab
- **Done when:** Fixed → Resolved, Not fixed → Reopened (with reopen count +1); volunteer sees only their village; cannot verify a ticket filed with their own phone number.

### M6: Dashboard (complaint overview)
- **Depends on:** M2 and M4 (for real numbers)
- **Build:** counts by status, total villages, recent tickets.
- **API:** `GET /api/dashboard/summary`
- **Page:** dashboard section on `index.html`
- **Done when:** counts match the database after creating and updating tickets.

### M7: News & Discovery
- **Depends on:** M1, admin login from M4
- **Build:** admin add, edit and delete news with a level; public list with tabs All / District / Taluk / Gram / Village and village-first discovery.
- **API:** `GET /api/news?level=&villageId=`, admin `POST/PUT/DELETE /api/admin/news`
- **Page:** `news.html`, admin "News" tab, news section on dashboard
- **Done when:** each tab shows only its level; choosing a village shows the most local news first.

### M8: Success Stories & Achievements
- **Depends on:** M1, admin login from M4
- **Build:** admin add, edit and delete stories and achievements with photo, featured toggle, delete confirmation; public cards with tabs.
- **API:** `GET /api/stories?type=`, admin `POST/PUT/DELETE /api/admin/stories`
- **Page:** `stories.html`, admin "Stories" tab, stories section on dashboard
- **Done when:** add, edit and delete work; only one item is featured at a time; the featured item appears in the banner.

### M9: Shivamogga map
- **Depends on:** M1
- **Build:** load `taluks.geojson`, plain-colour polygons, hover shows taluk name, click zooms in and shows village pins and the info panel (taluk name, gram count, village count), pin click shows village and gram, Back to district button.
- **API:** `GET /api/map/taluks/:id/summary`, `GET /api/map/taluks/:id/villages`
- **Page:** `map.html`
- **Done when:** all 7 taluks respond correctly to hover and click, and Back returns to the full view.

### M10: Language switcher
- **Depends on:** Phase 0 layout (can be built anytime; best after most pages exist)
- **Build:** `en.json`, `kn.json`, `hi.json`; `data-i18n` keys on all pages; navbar language dropdown; save choice in the browser; translated place names where available.
- **Done when:** every page switches language with no missing text and no layout break.

### M11: Voice input
- **Depends on:** M2
- **Build:** microphone button on the description field using the Web Speech API in the selected language; hide it if unsupported.
- **Done when:** speech fills the text box in English, Hindi and Kannada (where the browser supports it); typing still works.

---

## 5. Phase 2: Integration (adding the finished modules to the main app)

Do this step by step, in this order, and run the smoke test after each step.

| Step | Add to `main` | Integration checks |
|---|---|---|
| 1 | M1 + M2 | Form dropdowns come from the real location tables; Ticket ID is shown |
| 2 | M3 | Ticket created in step 1 can be tracked |
| 3 | M4 | Admin sees the ticket and can move it to Awaiting Verification |
| 4 | M5 | Volunteer verifies the same ticket; status and timeline update on the tracking page |
| 5 | M6 | Dashboard counts update after each step above |
| 6 | M7 | News tabs and village-first discovery appear on the dashboard and news page |
| 7 | M8 | Stories and featured banner appear on the dashboard and stories page |
| 8 | M9 | Map shows correct counts and pins from the same village data |
| 9 | M10 | Switch language on every page, including forms and error messages |
| 10 | M11 | Voice button works inside the integrated report form |

**Final integration checks**
- Navbar shows all links on all pages; Login goes to the right panel for each role.
- Citizens cannot open admin or volunteer pages by URL; volunteers cannot open admin pages.
- Public tracking never shows name or phone.

---

## 6. Phase 3: Testing and Polish

- **End-to-end demo script:** citizen files a complaint → tracks it → admin sets In Progress → admin marks Fixed → volunteer verifies Fixed → citizen sees Resolved with photo. Repeat with Not fixed to show Reopened.
- **Mobile check:** all pages on a phone-sized screen.
- **Language check:** English, Kannada, Hindi on every page.
- **Error cases:** empty form, wrong file type, big file, wrong login, unknown Ticket ID.
- **Demo data:** several tickets in different statuses, news at each level, 4 to 6 stories and achievements, at least 2 to 3 villages per taluk.
- **Documentation:** short README with setup steps, screenshots for the report.

## 7. Suggested Order and Rough Effort

| Order | Module | Rough effort |
|---|---|---|
| 1 | Phase 0 | 0.5 day |
| 2 | M1 | 0.5 day |
| 3 | M2 | 1 day |
| 4 | M3 | 0.5 day |
| 5 | M4 | 1.5 days |
| 6 | M5 | 1.5 days |
| 7 | M6 | 0.5 day |
| 8 | M7 | 1 day |
| 9 | M8 | 1 day |
| 10 | M9 | 1.5 days |
| 11 | M10 | 1 day |
| 12 | M11 | 0.5 day |
| 13 | Integration, testing, polish | 2 days |

These are rough estimates for one person and will vary with experience.

## 8. Optional Extras (only after everything above works)

- Scheme finder
- Overdue timers per category
- "Me too" counter
- "Report: still not fixed" button on resolved tickets
- Drop-a-pin on the complaint form
