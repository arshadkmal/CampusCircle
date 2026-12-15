# CampusCircle REST API & MongoDB Atlas ER Documentation

Modular Node.js, Express.js, and MongoDB Atlas (Mongoose) REST API for **Microtek College** (`BCA`, `MCA`, `BSc IT`).

- **Base URL**: `http://localhost:3000/api`
- **Authentication**: JWT Bearer token via `Authorization: Bearer <token>` (versioned against `Users.tokenVersion` for instant logout revocation)
- **Database**: MongoDB Atlas via Mongoose (`MONGODB_URI` environment variable; no mock database fallback)

---

## MongoDB Atlas Collections (7-Collection ER Structure)

| # | Collection | Mongoose Model | Key References & Unique Constraints |
| :--- | :--- | :--- | :--- |
| 1 | `users` | `UserModel` | `email` (unique, lowercase), `passwordHash` (`select: false`), `tokenVersion`, timestamps |
| 2 | `profiles` | `ProfileModel` | `user` -> `Users` (unique 1-to-1), academic info (`college`, `course`, `academicYear`), `bio`, `availability`, `progressTracks` |
| 3 | `skills` | `SkillModel` | `user` -> `Users` (many-to-1), unique compound index `{ user, normalizedName, type }` |
| 4 | `connections` | `ConnectionModel` | `sender` -> `Users`, `receiver` -> `Users`, partial unique index on canonical `pairKey` for `pending`/`accepted` |
| 5 | `skillcircles` | `SkillCircleModel` | `owner` -> `Users`, `title`, `targetSkill`, `learningGoal`, `members[]` (3–6 confirmed), `invitations[]` (separate), `circleStatus` |
| 6 | `sessions` | `SessionModel` | Exclusive `circle` -> `SkillCircles` XOR `connection` -> `Connections`, `topic`, `participants[]` -> `Users`, `status`, `progress` |
| 7 | `feedback` | `FeedbackModel` | `fromUser` -> `Users`, `toUser` -> `Users`, `session` -> `Sessions`, unique compound index `{ session, fromUser, toUser }` |

---

## Environment Configuration (Never Commit Credentials)

`.gitignore` ignores all `.env*` files except `.env.example`. Set these variables in your local `.env` or AI Studio Secrets panel:

```env
MONGODB_URI=mongodb+srv://<db_username>:<db_password>@<cluster>.mongodb.net/campuscircle?retryWrites=true&w=majority
JWT_SECRET=<your-strong-256-bit-secret>
JWT_EXPIRES_IN=7d
CORS_ORIGIN=http://localhost:3000
PORT=3000
```

Seed Microtek College sample records across all 7 collections:

```bash
npm run seed
```

---

## API Endpoints & Sample Requests

### Health Check
- `GET /api/health` — Returns service info, MongoDB Atlas connection status, and the 7 ER collections.

### 1. Authentication (`/api/auth`)
- `POST /api/auth/register` — Creates `Users` + 1-to-1 `Profiles` record atomically (with rollback on error), hashes password with bcrypt, returns JWT.
- `POST /api/auth/login` — Verifies bcrypt hash on `Users`, returns JWT + student profile.
- `POST /api/auth/logout` — Increments `Users.tokenVersion` to immediately invalidate active tokens.
- `GET /api/auth/me` — Returns authenticated student (`Users` + `Profiles`).
- `PATCH /api/auth/password` — Updates bcrypt password hash and increments `tokenVersion`.

```bash
curl -X POST http://localhost:3000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Aarav Sharma",
    "email": "aarav.sharma@microtek.edu.in",
    "password": "StrongPassword@123",
    "college": "Microtek College",
    "course": "BCA",
    "academicYear": "2nd Year"
  }'
```

### 2. Student Profiles (`/api/profiles`)
- `GET /api/profiles/me` — Own profile, skills, and completion score.
- `PATCH /api/profiles/me` — Update academic info, bio, availability, or profile image.
- `GET /api/profiles/:id` — Public peer profile (never exposes `Users.email` or `passwordHash`).

### 3. Skills (`/api/skills`)
- `GET /api/skills?type=teach|learn`
- `POST /api/skills`
- `PATCH /api/skills/:id`
- `DELETE /api/skills/:id`

### 4. Student Discovery (`/api/students`)
- `GET /api/students?college=Microtek%20College&course=MCA&skill=React&proficiency=Advanced&day=Thu`

### 5. Matching Engine (`/api/matches`)
- `GET /api/matches?limit=10&sameCollegeOnly=false`

### 6. Connections (`/api/connections`)
- `GET /api/connections?status=pending|accepted|declined`
- `POST /api/connections` (`{ "receiverId": "<USER_ID>", "note": "..." }`)
- `PATCH /api/connections/:id/status` (`{ "status": "accepted" | "declined" }` — receiver only)
- `DELETE /api/connections/:id`

### 7. Skill Circles (`/api/circles`)
- `GET /api/circles?circleStatus=forming|active|completed&mine=true`
- `POST /api/circles` (`{ "title": "React & TypeScript Lab", "targetSkill": "React", "learningGoal": "...", "location": "Computer Lab 2", "minMembers": 3, "maxMembers": 6 }`)
- `GET /api/circles/:id` (private details restricted to confirmed members)
- `POST /api/circles/:id/invite` (`{ "userId": "<USER_ID>" }`)
- `POST /api/circles/:id/invitations/respond` (`{ "decision": "accepted" | "declined" }`)
- `POST /api/circles/:id/leave`
- `PATCH /api/circles/:id/status` (`{ "circleStatus": "completed" }`)
- `POST /api/circles/:id/notes` (`{ "content": "..." }`)

### 8. Learning Sessions (`/api/sessions`)
- `GET /api/sessions?status=scheduled|confirmed|completed|cancelled`
- `POST /api/sessions` (`{ "topic": "...", "sessionType": "circle" | "connection", "circleId": "...", "scheduledDate": "...", "startTime": "4:00 PM", "endTime": "5:00 PM", "durationHours": 1, "location": "Computer Lab 2" }`)
- `GET /api/sessions/:id`
- `PATCH /api/sessions/:id/status` (`{ "status": "completed", "completionSummary": "..." }`)
- `POST /api/sessions/:id/progress` (`{ "summary": "...", "skillsPracticed": ["React"] }`)

### 9. Progress Tracking (`/api/progress`)
- `GET /api/progress`
- `POST /api/progress/tracks`
- `PATCH /api/progress/tracks/:id/milestones/:milestoneId`
- `DELETE /api/progress/tracks/:id`

### 10. Feedback (`/api/feedback`)
- `GET /api/feedback?direction=all|received|given`
- `POST /api/feedback` (`{ "sessionId": "<COMPLETED_SESSION_ID>", "toUserId": "<PARTICIPANT_ID>", "rating": 5, "comment": "..." }`)
