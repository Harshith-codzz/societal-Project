# PRD: Gram Panchayat Grievance & Information Portal

| | |
|---|---|
| **Project** | Gram Panchayat website (college project) |
| **Region** | Shivamogga (Shimoga) district, Karnataka, India |
| **Author** | Harshith |
| **Version** | 1.0 (draft) |
| **Date** | 19 Dec 2026 |
| **Related docs** | `plan.md`, `schema.md`, `tech-stack.md` |

---

## 1. Overview

A web portal where villagers of Shivamogga district can report local problems (water, roads, electricity, sanitation), track them with a Ticket ID, and read local news and success stories. The panchayat office (admin) manages the complaints, and a local **volunteer** independently verifies on-site that a problem is really fixed before the ticket is closed. A district map shows the taluks and their villages.

## 2. Problem Statement

- Villagers often have no simple way to report problems or to find out what happened to them.
- Complaints get marked "done" without anyone outside the office confirming the work.
- Many villagers are more comfortable in Kannada or Hindi than English, and many find typing hard.
- Local news, announcements and success stories are scattered and hard to discover.

## 3. Goals and Non-goals

### Goals
1. Let any citizen file a complaint in under 2 minutes, with no account.
2. Give every complaint a Ticket ID that can be tracked without login.
3. Make closure trustworthy: only a volunteer can mark a ticket Resolved, with photo proof.
4. Support English, Kannada and Hindi across the interface.
5. Present local news (district to village level) and success stories in one place.
6. Show a clear Shivamogga taluk map with village pins.

### Non-goals (v1)
- No citizen accounts or login.
- No gram panchayat or village boundary polygons (taluk polygons only).
- No complaint data on the map.
- No payments, SMS or email notifications.
- No native mobile app (the website must be mobile-friendly).

## 4. Users and Roles

| Role | Login | Description | Main needs |
|---|---|---|---|
| **Citizen** | None | Villager or resident | Report a problem, track it, read news and stories |
| **Admin** | Username + password | Panchayat office staff | Manage tickets, news, stories, volunteers |
| **Volunteer** | Phone + PIN | Trusted local person (e.g. teacher, anganwadi or ASHA worker, youth member) | Verify on-site that work is done |

## 5. Scope and Priorities

**Must have (MVP):** M1 to M9 below. **Should have:** language switcher and voice input. **Could have:** optional extras (section 11).

| ID | Module | Priority |
|---|---|---|
| M1 | Location data (taluk, gram panchayat, village) | Must |
| M2 | Complaint submission | Must |
| M3 | Ticket tracking | Must |
| M4 | Admin login and ticket management | Must |
| M5 | Volunteer login and verification | Must |
| M6 | Dashboard (complaint overview) | Must |
| M7 | News & Discovery | Must |
| M8 | Success Stories & Achievements | Must |
| M9 | Shivamogga map | Must |
| M10 | Language switcher (en, kn, hi) | Should |
| M11 | Voice complaint input | Should |

## 6. Functional Requirements

### M1: Location data
- FR-1.1 The system stores a hierarchy: district → taluk → gram panchayat → village.
- FR-1.2 The 7 taluks of Shivamogga district are available: Shivamogga, Bhadravathi, Thirthahalli, Hosanagara, Sagara, Sorab, Shikaripura.
- FR-1.3 Each village has latitude and longitude for map pins.
- FR-1.4 Dropdowns are cascading: choosing a taluk filters grams, choosing a gram filters villages.

### M2: Complaint submission (citizen)
- FR-2.1 Form fields: taluk, gram, village, category, description, photo (optional), name, phone.
- FR-2.2 Categories: water, roads, electricity, sanitation, other.
- FR-2.3 Photo: JPG or PNG, max 5 MB.
- FR-2.4 On submit the system creates a complaint with status **Submitted** and shows a unique, non-guessable Ticket ID (format `GP-XXXXXX`) with a Copy button.
- FR-2.5 Input is validated on both client and server (phone format, required fields, length limits).

### M3: Ticket tracking (citizen)
- FR-3.1 Citizen enters a Ticket ID to see the ticket.
- FR-3.2 The page shows category, village, description, current status and a timeline of status changes.
- FR-3.3 When Resolved, the volunteer's verification photo and remark are shown.
- FR-3.4 The tracking page never shows the citizen's name or phone number.

### M4: Admin
- FR-4.1 Admin logs in with username and password.
- FR-4.2 Ticket list with filters (taluk, village, category, status) and search by Ticket ID.
- FR-4.3 Admin can set status **Submitted → In Progress**, add remarks, and click **Mark as Fixed**, which moves the ticket to **Awaiting Verification**.
- FR-4.4 Admin cannot set a ticket to Resolved. Only the volunteer verification can.
- FR-4.5 Reopened tickets are badged and show their reopen count.
- FR-4.6 Tickets that stay in Awaiting Verification for more than 7 days are flagged "Overdue verification".
- FR-4.7 Admin manages volunteers: add, edit, deactivate or delete, reset PIN.
- FR-4.8 Admin manages news (M7) and stories (M8).

### M5: Volunteer
- FR-5.1 Volunteer logs in with phone number and PIN.
- FR-5.2 The volunteer sees only Awaiting Verification tickets from their own village.
- FR-5.3 The volunteer submits **Fixed** or **Not fixed**, a site photo and an optional remark.
- FR-5.4 Fixed → ticket becomes **Resolved**. Not fixed → ticket becomes **Reopened** and goes back to the admin; reopen count increases.
- FR-5.5 A volunteer cannot verify a ticket whose citizen phone number equals their own.

### M6: Dashboard
- FR-6.1 Counts: total, pending (submitted), in progress, awaiting verification, resolved, reopened.
- FR-6.2 Recent tickets list with status.
- FR-6.3 Total villages count.
- FR-6.4 The dashboard has three separate sections: Complaints overview, News & Discovery, Success Stories.

### M7: News & Discovery
- FR-7.1 Admin posts news with a level: district, taluk, gram or village, and the matching place.
- FR-7.2 Citizens see filter tabs: **All / District / Taluk / Gram / Village**.
- FR-7.3 If the citizen picks their village, news for that village and its gram, taluk and district is shown, most local first.

### M8: Success Stories & Achievements
- FR-8.1 Admin can **add, edit and delete** stories and achievements (delete asks for confirmation; deletion is permanent in v1).
- FR-8.2 Fields: type (story or achievement), title, person name, village, description, scheme (optional), photo, date.
- FR-8.3 Admin can mark one item as featured; it appears in the top banner.
- FR-8.4 Citizens see cards with tabs **All / Success Stories / Achievements**.

### M9: Map
- FR-9.1 A separate **Map** page shows the 7 taluk polygons of Shivamogga district in one plain colour.
- FR-9.2 **Hover** on a taluk shows only the taluk name (and highlights it).
- FR-9.3 **Click** on a taluk zooms in, shows the taluk's village pins, and an info panel with the taluk name, number of gram panchayats and number of villages.
- FR-9.4 Clicking a pin shows the village name and its gram panchayat.
- FR-9.5 A **Back to district** button returns to the full view.

### M10: Languages
- FR-10.1 Interface languages: English, Kannada, Hindi, switchable from the navbar on every page.
- FR-10.2 The chosen language is remembered in the browser.
- FR-10.3 Interface text is translated; news and story content is shown as the admin entered it.

### M11: Voice input
- FR-11.1 The complaint description has a microphone button that converts speech to text in the selected language (en-IN, kn-IN, hi-IN).
- FR-11.2 If the browser doesn't support speech recognition, the button is hidden and typing still works.

## 7. Ticket Lifecycle

| From | Action | To | Who |
|---|---|---|---|
| (new) | Citizen submits | Submitted | Citizen |
| Submitted | Admin starts work | In Progress | Admin |
| In Progress | Admin marks fixed | Awaiting Verification | Admin |
| Awaiting Verification | Volunteer: Fixed | Resolved | Volunteer |
| Awaiting Verification | Volunteer: Not fixed | Reopened | Volunteer |
| Reopened | Admin works again | In Progress | Admin |

No volunteer action within 7 days: the ticket stays in Awaiting Verification and is flagged as overdue for the admin (it is never auto-resolved).

## 8. Non-functional Requirements

- **Privacy:** citizen name and phone visible to admin only. Ticket IDs are random so they cannot be guessed. Passwords and PINs stored hashed.
- **Security:** input validation, parameterized SQL, file type and size checks, role-based access on all admin and volunteer routes, login attempt limiting.
- **Usability:** mobile-first responsive layout, large tap targets, simple wording, works on low-end phones.
- **Performance:** pages load in under 3 seconds on a normal mobile connection; images are size-limited.
- **Accessibility:** readable contrast, labels on all form fields, keyboard-usable forms.
- **Browser support:** current Chrome, Edge, Firefox and Safari. Voice input depends on browser support.

## 9. Success Metrics (for demo and evaluation)

- A complaint can go from Submitted to Resolved end to end in the live demo.
- All three languages switch correctly on every page.
- Map hover and click behave as specified for all 7 taluks.
- Zero unauthorized access to admin or volunteer pages in testing.
- Reopen rate and average time from Fixed to Verified are shown on the dashboard (optional).

## 10. Assumptions and Open Decisions

| # | Item | Status |
|---|---|---|
| 1 | Tech stack: HTML/CSS/JS + Node.js/Express + MySQL (see `tech-stack.md`) | Recommended, to be confirmed |
| 2 | Story and achievement delete is permanent | Assumed |
| 3 | Volunteers log in with phone + PIN (several volunteers per village are possible) | Assumed |
| 4 | Taluk boundary GeoJSON and village coordinates are collected from public sources and entered manually for demo villages | Assumed |
| 5 | Demo uses sample data; no real citizen data | Assumed |

## 11. Optional Extras (only if time allows)

- Scheme finder: a short questionnaire that suggests government schemes a person may qualify for.
- Overdue timers per category (e.g. water 3 days, roads 14 days).
- "Me too" counter on duplicate complaints.
- "Report: still not fixed" button on resolved tickets.
- Drop-a-pin location on the complaint form.

## 12. Glossary

- **Gram Panchayat:** village-level local government body.
- **Taluk:** an administrative sub-division of a district.
- **Ticket ID:** unique code given to a complaint, used to track it.
- **Volunteer:** an independent local person who verifies that work is complete.
