# CampusCircle — Skill Connect

**CampusCircle — Skill Connect** is a full-stack college peer-learning and skill-exchange platform built for **Microtek College** students across **BCA**, **MCA**, and **BSc IT** programs. Students create accounts, list skills they can teach and want to learn, receive explainable rule-based peer match recommendations, manage connection requests, collaborate in 3–6 member Skill Circles, schedule learning sessions, track skill milestones, and exchange verified peer feedback.

---

## Verified Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 19, TypeScript, Vite 8, Tailwind CSS 4 |
| **Backend** | Node.js (v22+), Express.js 4, TypeScript (`tsx` in dev, `esbuild` production bundle) |
| **Database** | MongoDB Atlas via Mongoose 9 ODM (7-collection ER architecture) |
| **Authentication & Security** | JWT (`jsonwebtoken`, HS256), `bcryptjs` password hashing, `HttpOnly` session cookies (`cc_session`), CSRF header/origin verification, `helmet`, `cors` allowlist, `express-rate-limit`, NoSQL key sanitization |
| **Validation** | Zod 4 request/query validation + Mongoose schema validation |
| **Automated Testing** | Node.js Test Runner (`node:test`), `supertest`, `mongodb-memory-server` |

---

## Architecture & 7-Collection MongoDB ER Schema

```text
React 19 + TypeScript SPA (src/services/*)
        │  REST JSON over /api/* (HttpOnly cookie + Bearer JWT + X-Requested-With)
        ▼
Express.js REST API (server/routes -> controllers -> services)
        │  Zod validation + JWT/RBAC middleware + Mongoose ODM
        ▼
MongoDB Atlas (7 Collections)
  1. Users         — email (unique), passwordHash, tokenVersion, timestamps
  2. Profiles      — user (ref Users, unique), academic info, bio, availability, progressTracks, metrics
  3. Skills        — user (ref Users), name, normalizedName, category, type (teach/learn), proficiency
  4. Connections   — sender, receiver, pairKey (unique), status (pending/accepted/declined), note
  5. SkillCircles  — owner, title, targetSkill, learningGoal, members (3–6 confirmed), invitations, circleStatus
  6. Sessions      — circle XOR connection, organizer, topic, scheduledDate, startTime/endTime, participants, progress
  7. Feedback      — fromUser, toUser, session (unique compound index), rating (1–5), comment
```

---

## Environment Configuration

Copy `.env.example` to `.env` and fill in your real values (never commit `.env` to GitHub):

```bash
cp .env.example .env
```

Required variables:

| Variable | Required In | Description |
| :--- | :--- | :--- |
| `MONGODB_URI` | Development & Production | MongoDB Atlas SRV connection string (`mongodb+srv://<user>:<pass>@<cluster>.mongodb.net/campuscircle?retryWrites=true&w=majority`) |
| `JWT_SECRET` | **Mandatory in Production** (min 32 chars) | Secret signing key for HS256 JWTs (`openssl rand -hex 32`) |
| `JWT_EXPIRES_IN` | Optional (default `7d`) | Token expiry duration |
| `PORT` | Optional (default `3000`) | HTTP server port |
| `CORS_ORIGIN` | Production | Comma-separated allowlisted frontend origins |
| `APP_URL` | Optional | Public deployed URL |

> **Security Note:** In production (`NODE_ENV=production`), the server refuses to start unless `JWT_SECRET` is explicitly set and at least 32 characters long.

---

## Local Development

```bash
# 1. Install dependencies
npm install

# 2. (Optional) Seed sample Microtek College data into your configured MongoDB Atlas cluster
npm run seed

# 3. Start full-stack Express + Vite dev server on http://localhost:3000
npm run dev
```

### Offline Demo Mode vs Live Mode
- **Live Mode (Default):** Sign in or register a student account. Every screen reads and writes directly to `/api/*` and MongoDB Atlas with zero mock data.
- **Offline Demo Mode:** Accessible only via explicit **Explore Demo Dashboard** / **Offline Demo Mode** buttons on the Landing or Login pages for UI walkthroughs when MongoDB is unavailable. A banner clearly identifies Demo Mode and changes are never written to MongoDB.

---

## Automated Testing & Type Checking

```bash
# TypeScript static check across frontend and backend
npm run lint

# Run all 23 automated unit, HTTP/API integration, concurrency, security, and 3-account E2E tests
NODE_ENV=test npm test
```

The integration test suite runs against a real, isolated in-memory MongoDB engine (`mongodb-memory-server`) and verifies all 10 API modules, including concurrent Skill Circle capacity caps (max 6), atomic session completion, schedule conflict rejection, `HttpOnly` cookie session restore, CSRF enforcement, and the full 3-student Microtek College end-to-end journey.

---

## Production Build & Deployment

```bash
# 1. Build frontend static assets (dist/) and bundle backend (dist/server.mjs)
npm run build

# 2. Run in production mode (requires MONGODB_URI and 32+ char JWT_SECRET)
NODE_ENV=production npm start
```

- Single-service deployment works out of the box on Render, Railway, Cloud Run, or any Node 22+ host: `dist/server.mjs` serves both the `/api/*` REST API and the compiled React SPA (`dist/index.html`).
- Ensure your MongoDB Atlas cluster allows network access from your deployment host (or IP allowlist) and that `MONGODB_URI`, `JWT_SECRET`, and `CORS_ORIGIN` are configured as host secrets.

---

## Documentation Index

- [`docs/API_DOCUMENTATION.md`](docs/API_DOCUMENTATION.md) — Full REST API reference for all 10 modules
- [`docs/IMPLEMENTATION_STATUS.md`](docs/IMPLEMENTATION_STATUS.md) — Honest feature-by-feature completion audit
- [`docs/TEST_REPORT.md`](docs/TEST_REPORT.md) — Automated unit, integration, E2E, production, and browser test results
- [`docs/SYNOPSIS_TECH_STACK_REVISION.md`](docs/SYNOPSIS_TECH_STACK_REVISION.md) — Exact updates for aligning the academic project synopsis with the implemented stack
