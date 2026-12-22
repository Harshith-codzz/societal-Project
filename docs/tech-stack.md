# Tech Stack: Gram Panchayat Portal

**Status: recommended, pending your confirmation.** The stack was the last open decision. This is the one I suggest for a college project because it is simple, widely taught, free, and needs no paid services.

Related docs: `PRD.md`, `plan.md`, `schema.md`

---

## 1. Summary

| Layer | Choice | Why |
|---|---|---|
| Front end | HTML5, CSS3, vanilla JavaScript (ES modules) | No build step, easy to demo and explain |
| Styling | Plain CSS, optionally Bootstrap 5 | Bootstrap gives a responsive mobile layout quickly |
| Back end | Node.js (current LTS) + Express | One language across front and back end, small and fast to build |
| Database | MySQL 8 (`utf8mb4`) | Relational data fits the location hierarchy and joins; handles Kannada and Hindi text |
| Map | Leaflet + OpenStreetMap tiles + GeoJSON | Free, no API key, supports hover and click on polygons |
| Voice input | Browser Web Speech API | No server or cost needed |
| Languages | JSON translation files + small JS helper | Simple and no library needed |
| Auth | Hashed passwords/PINs (bcrypt) + signed tokens or sessions | Standard and safe for admin and volunteer roles |
| File uploads | Multer (stored on local disk) | Simple for photos of problems and verification |
| Version control | Git + GitHub | Each module on its own branch (see `plan.md`) |

## 2. Architecture

```mermaid
flowchart LR
    B[Browser: HTML / CSS / JS] -->|REST JSON| A[Express API]
    A --> D[(MySQL)]
    A --> U[uploads folder: photos]
    B --> L[Leaflet map + OSM tiles]
    B --> V[Web Speech API]
    B --> T[taluks.geojson]
```

- The browser pages call the Express API with `fetch`.
- The API checks the role (citizen, admin, volunteer), talks to MySQL, and stores photos in `/uploads`.
- The map loads the taluk boundaries from a static GeoJSON file and asks the API for counts and village pins.

## 3. Back-end Libraries

| Package | Use |
|---|---|
| `express` | Web server and routing |
| `mysql2` | MySQL driver (use prepared statements only) |
| `bcrypt` | Hashing admin passwords and volunteer PINs |
| `jsonwebtoken` or `express-session` | Login state for admin and volunteer |
| `multer` | Photo uploads with type and size limits |
| `express-validator` | Server-side input validation |
| `helmet` | Safer HTTP headers |
| `express-rate-limit` | Limits login attempts and complaint spam |
| `cors` | Only if front end and API run on different ports |
| `dotenv` | Secrets and settings in `.env` |
| `nanoid` (or `crypto`) | Random, non-guessable Ticket IDs |

## 4. Front-end Pieces

| Piece | Notes |
|---|---|
| Pages | Home/dashboard, Report a Problem, Track Ticket, News, Success Stories, Map, Login, Admin panel, Volunteer panel |
| Shared layout | One navbar (with language switcher) and footer reused on every page |
| i18n | `/locales/en.json`, `/locales/kn.json`, `/locales/hi.json`; elements use `data-i18n` keys; choice saved in `localStorage` |
| Fonts | A font that supports Kannada and Devanagari (for example Noto Sans Kannada, Noto Sans Devanagari) |
| Map | Leaflet `L.geoJSON` for polygons, `mouseover`/`click` events, `fitBounds` to zoom into a taluk, markers for villages |
| Voice | `SpeechRecognition` / `webkitSpeechRecognition` with `lang` set to `en-IN`, `kn-IN` or `hi-IN` |

**Voice caveat:** speech recognition works best in Chrome and Edge, and Kannada accuracy can vary. The microphone button is hidden when the browser doesn't support it, and typing always works.

## 5. Suggested Folder Structure

```
gram-panchayat/
├─ server/
│  ├─ index.js
│  ├─ config/db.js
│  ├─ middleware/        (auth, roles, upload, validation)
│  ├─ routes/            (locations, complaints, tracking, admin, volunteer,
│  │                      dashboard, news, stories, map)
│  ├─ services/          (ticketId, statusRules)
│  └─ uploads/           (problem photos, verification photos)
├─ client/
│  ├─ index.html, report.html, track.html, news.html,
│  │  stories.html, map.html, login.html, admin.html, volunteer.html
│  ├─ css/
│  ├─ js/                (one file per module + shared api.js, i18n.js)
│  ├─ locales/           (en.json, kn.json, hi.json)
│  └─ data/taluks.geojson
├─ database/
│  ├─ schema.sql         (from schema.md)
│  └─ seed.sql
├─ docs/                 (PRD.md, plan.md, schema.md, tech-stack.md)
├─ .env.example
└─ package.json
```

## 6. Configuration (`.env`)

```
PORT=3000
DB_HOST=localhost
DB_USER=...
DB_PASSWORD=...
DB_NAME=gram_panchayat
JWT_SECRET=change-me
UPLOAD_MAX_MB=5
```

Never commit the real `.env` file. Commit only `.env.example`.

## 7. Security Choices

- All SQL uses prepared statements (no string-built queries).
- Passwords and PINs are hashed with bcrypt.
- Uploads: only JPG and PNG, 5 MB limit, files renamed on the server.
- Role checks on every admin and volunteer route.
- Public tracking returns no name or phone number.
- Login and complaint endpoints are rate limited.

## 8. Tools

| Tool | Use |
|---|---|
| VS Code | Editor |
| MySQL Workbench | Design and inspect the database |
| Postman or Thunder Client | Test each API before building its page |
| Git + GitHub | Version control, one branch per module |
| Browser dev tools | Mobile view testing |

## 9. Alternatives Considered

| Option | Why not first choice |
|---|---|
| React + Firebase | Faster auth and hosting, but the relational location data and role rules fit SQL better, and it adds a build step and cloud setup |
| Python + Flask + MySQL/SQLite | Also a good fit; choose it if you are more comfortable in Python |
| Google Maps instead of Leaflet | Needs an API key and billing setup; Leaflet is free |
| SQLite instead of MySQL | Simplest to set up, but MySQL is the more common requirement for college projects and handles more users |

## 10. Hosting (optional)

For the demo, running locally on a laptop is enough. If you want a public link, many free-tier hosts can run a Node app with a MySQL database; check their current free limits before choosing.

## 11. To Confirm

1. Are you happy with Node.js/Express + MySQL, or do you prefer Flask or React + Firebase?
2. Use plain CSS or Bootstrap 5?
