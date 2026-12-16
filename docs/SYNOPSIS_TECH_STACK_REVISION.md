# Academic Synopsis — Technology Stack & Architecture Revision Guide

Use this checklist to update your **CampusCircle — Skill Connect** project synopsis and final report so every technical claim matches the actual verified codebase in this repository.

---

## 1. Replace Outdated Technology Stack Claims

| Synopsis Section | Remove / Replace If Present | Replace With (Verified Implemented Stack) |
| :--- | :--- | :--- |
| **Frontend Framework & Styling** | Bootstrap, Material UI, plain JavaScript/Create React App, Next.js | **React 19, TypeScript, Vite 8, Tailwind CSS 4** |
| **Backend Runtime & API** | Plain JS Express, PHP, Laravel, Django, ASP.NET, GraphQL | **Node.js (v22+), Express.js 4, TypeScript, modular REST API (`/api/*`)** |
| **Database & ODM/ORM** | PostgreSQL, MySQL, SQLite, Prisma, Drizzle, Firebase Firestore, Supabase | **MongoDB Atlas** with **Mongoose 9 ODM** (7 normalized collections) |
| **Authentication & Session Security** | Plain `localStorage` tokens, session-less mock login, Passport.js | **JWT (`jsonwebtoken`, HS256)** + **`bcryptjs`** password hashing + **`HttpOnly` session cookies (`cc_session`)** + **CSRF header/origin checks** + **`tokenVersion` logout/password-change revocation** |
| **Input Validation & Security** | Unspecified or Express-validator only | **Zod 4** request/query schemas, **Helmet** security headers, allowlisted **CORS**, **express-rate-limit**, and **NoSQL operator key sanitization** |
| **Real-Time / Caching Claims** | Redis, Socket.IO, WebSockets, Push/SMTP Email Services | **Remove these claims** — CampusCircle uses RESTful JSON APIs with live database-backed refreshes; notification toggles are browser UI preferences. |
| **Testing Stack** | Manual testing only / Jest / Mocha | **Node.js Test Runner (`node:test`)**, **Supertest**, and **MongoDB Memory Server** (23 automated unit, API integration, concurrency, and 3-account E2E tests) |

---

## 2. Database Design Section (Exact 7 Collections)

Update your ER Diagram / Schema section to list these exact 7 MongoDB collections:

1. **`Users`** — Unique lowercase email, `bcryptjs` password hash, `tokenVersion` (for token revocation), timestamps.
2. **`Profiles`** — 1:1 unique reference to `Users`, academic info (`Microtek College`, `BCA` / `MCA` / `BSc IT`, `1st Year`–`3rd Year`), bio, weekly availability matrix, avatar reference, `publicDirectory` privacy flag, embedded milestone `progressTracks`, and aggregated `averageRating`, `ratingsCount`, and `sessionsCompleted`.
3. **`Skills`** — Reference to `Users`, skill name + normalized lowercase name, category, type (`teach` | `learn`), proficiency (`Beginner` | `Intermediate` | `Advanced`), unique compound index `(user, normalizedName, type)`.
4. **`Connections`** — `sender`, `receiver`, direction-independent unique `pairKey`, status (`pending` | `accepted` | `declined`), optional note, timestamps.
5. **`SkillCircles`** — `owner`, `title`, `targetSkill`, `learningGoal`, `location`, `isPrivate`, `minMembers` (3), `maxMembers` (6), `circleStatus` (`forming` | `active` | `completed`), confirmed `members[]`, separate `invitations[]`, and shared `notes[]`.
6. **`Sessions`** — Exclusively linked to either `circle` (active circle with >= 3 confirmed members) OR `connection` (accepted 1:1 connection), `organizer`, `topic`, `scheduledDate`, `startTime`/`endTime`, `durationHours`, `participants[]`, `status` (`scheduled` | `confirmed` | `completed` | `cancelled`), and session `progress` notes.
7. **`Feedback`** — `fromUser`, `toUser`, `session` (unique compound index preventing duplicate reviews per participant pair per completed session), integer `rating` (1–5), and `comment`.

---

## 3. Core Business Logic Claims (Verified in Code & Tests)

- **Explainable Rule-Based Matching:** Deterministic scoring engine (not an opaque ML black box) combining desired-skill matches, reciprocal exchange bonuses, proficiency suitability, overlapping availability slots, and same-college boost, returning a point-by-point human-readable explanation for every recommendation.
- **Skill Circle Governance:** Pending invitations are tracked separately from confirmed membership; circles activate only when confirmed members reach **3** and are capped atomically at **6** members to prevent race-condition overbooking.
- **Scheduling Integrity:** Rejects past dates/times, invalid time ranges, unactivated circles, unaccepted connections, and overlapping participant schedules (`409 SESSION_CONFLICT`).
- **Trust & Verified Reviews:** Peer feedback is unlocked only after session completion, restricted strictly to session participants, blocks self-review and duplicates, and automatically recalculates recipient average ratings in MongoDB.
