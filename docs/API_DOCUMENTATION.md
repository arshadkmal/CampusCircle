# CampusCircle — REST API Documentation

**Base URL:** `/api`  
**Content-Type:** `application/json`  
**Standard Success Envelope:** `{ "success": true, "data": { ... } }`  
**Standard Error Envelope:** `{ "success": false, "error": { "code": "...", "message": "...", "details": [...] } }`

---

## Authentication & CSRF Model

- **Browser Sessions:** `POST /api/auth/register` and `POST /api/auth/login` return a signed HS256 JWT **and** set an `HttpOnly` cookie named `cc_session` (`SameSite=Lax` on local HTTP; `Secure; SameSite=None; Partitioned` over HTTPS/production).
- **No `localStorage` Tokens:** The React frontend holds the Bearer token in memory only and restores sessions across page reloads via `GET /api/auth/me` using the `HttpOnly` cookie.
- **CSRF Guard:** Any mutating request (`POST`, `PATCH`, `PUT`, `DELETE`) authenticated solely via cookie requires either an `X-Requested-With` header or a same-host `Origin` header; otherwise the API rejects it with `403 CSRF_FAILED`.
- **Token Revocation:** `POST /api/auth/logout` and `PATCH /api/auth/password` increment `Users.tokenVersion`, immediately invalidating previously issued tokens (`401 TOKEN_REVOKED`).

---

## Health Check

### `GET /api/health`
Public endpoint reporting API readiness and MongoDB Atlas connection status (no credentials exposed).

---

## 1. Authentication (`/api/auth`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/register` | Public | Register a new student account (`name`, `email`, `password` >= 8 chars, `college`, `course`: `BCA \| MCA \| BSc IT`, `academicYear`: `1st Year \| 2nd Year \| 3rd Year`). Returns `201`, sets `cc_session` cookie. Rejects duplicate email (`409`). |
| `POST` | `/api/auth/login` | Public | Authenticate with `email` + `password`. Returns `200`, sets `cc_session` cookie. Rejects invalid credentials (`401`). |
| `GET` | `/api/auth/me` | Required | Returns authenticated student profile (`200`). Used for silent session restoration on browser refresh. |
| `PATCH` | `/api/auth/password` | Required | Verifies `currentPassword`, hashes `newPassword` (>= 8 chars), increments `tokenVersion`, returns refreshed token and updated cookie (`200`). |
| `POST` | `/api/auth/logout` | Required | Increments `tokenVersion` and clears `cc_session` cookie (`200`). |

---

## 2. Student Profiles (`/api/profiles`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/profiles/me` | Required | Returns current student's profile, teach/learn skills, and completion score (`200`). |
| `PATCH` | `/api/profiles/me` | Required | Updates `name`, `college`, `course`, `academicYear`, `bio`, `availability`, `profileImage` (HTTPS or relative path only), `preferredMode`, and `publicDirectory` (`200`). |
| `GET` | `/api/profiles/:id` | Required | Returns another student's profile and skills. Enforces privacy: returns `403` if `publicDirectory === false` and viewer is not connected to the student. |

---

## 3. Skills Management (`/api/skills`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/skills` | Required | Lists authenticated student's skills. Optional query `?type=teach\|learn`. |
| `POST` | `/api/skills` | Required | Adds a skill (`name`, `category`, `type`, `proficiency`: `Beginner \| Intermediate \| Advanced`, `description`). Duplicate `(user, normalizedName, type)` returns `409`. |
| `PATCH` | `/api/skills/:id` | Required | Updates an owned skill (`200`). Non-owner attempts return `403`. |
| `DELETE` | `/api/skills/:id` | Required | Deletes an owned skill (`200`). Non-owner attempts return `403`. |

---

## 4. Student Discovery (`/api/students`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/students` | Required | Discovers classmates with `publicDirectory: true` (excludes self). Supports query filters: `q`, `college`, `course`, `skill`, `skillType`, `proficiency`, `day`, `sortBy` (`rating\|sessions\|newest`), `page`, `limit`. Hydrates teach/learn skills and existing connection status. |

---

## 5. Explainable Matching Engine (`/api/matches`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/matches` | Required | Runs rule-based explainable matching across discoverable peers (`?limit=30&sameCollegeOnly=false`). Excludes self and private profiles. Scores based on: skills they teach that you want to learn, reciprocal skills you teach that they want to learn, proficiency suitability, overlapping availability slots, and same-college bonus. Every recommendation includes `score`, `isReciprocal`, `overlappingSlots`, `reasons[]`, and human-readable `explanation`. |

---

## 6. Connections (`/api/connections`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/connections` | Required | Lists connections grouped as `all`, `incoming`, `outgoing`, `accepted`, `declined`. Optional `?status=pending\|accepted\|declined`. |
| `POST` | `/api/connections` | Required | Sends connection request (`receiverId`, optional `note`). Rejects self-request (`400`) and duplicate pair regardless of direction (`409`). |
| `PATCH` | `/api/connections/:id/status` | Required | Receiver accepts or declines a pending request (`status: "accepted" \| "declined"`). Sender or third parties receive `403`. |
| `DELETE` | `/api/connections/:id` | Required | Cancels an outgoing pending request or removes an accepted connection (participants only). |

---

## 7. Skill Circles (`/api/circles`)

Business rules enforced server-side:
- **3–6 Confirmed Members:** Minimum 3 confirmed members activates `forming -> active`; maximum 6 confirmed members enforced atomically via conditional `findOneAndUpdate`.
- **Pending Invitations Excluded:** Invitations never count toward `confirmedCount` or activation.
- **Privacy:** Private circles (`isPrivate: true`) are visible only to confirmed members and pending invitees (`403` for outsiders); direct join is blocked on private circles (`403 INVITATION_REQUIRED`).

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/circles` | Required | Lists accessible circles (public circles + circles where user is confirmed member or pending invitee). Supports `?circleStatus=forming\|active\|completed` and `?mine=true`. |
| `POST` | `/api/circles` | Required | Creates a Skill Circle (`title`, `targetSkill`, `learningGoal`, `location`, `minMembers` 3–6, `maxMembers` 3–6, `isPrivate`). Creator becomes confirmed `owner` (`confirmedCount: 1`, `circleStatus: "forming"`). |
| `GET` | `/api/circles/:id` | Required | Returns full details, confirmed members, pending invitations (for confirmed members), and notes. |
| `POST` | `/api/circles/:id/invite` | Required | Confirmed member invites another student (`userId`). Rejects duplicates and full circles. |
| `POST` | `/api/circles/:id/invitations/respond` | Required | Invitee responds with `decision: "accepted" \| "declined"`. Atomic acceptance guarantees confirmed members never exceed `maxMembers` (`409 CIRCLE_FULL`) and activates circle at `>= 3`. |
| `POST` | `/api/circles/:id/join` | Required | Joins a public (`isPrivate: false`) circle atomically up to `maxMembers`. Rejects private circles (`403`). |
| `POST` | `/api/circles/:id/leave` | Required | Member leaves a circle (owner cannot leave while other members remain). Reverts `active -> forming` if confirmed count drops below `minMembers`. |
| `PATCH` | `/api/circles/:id/status` | Required | Owner marks circle `completed` (`circleStatus: "completed"`). |
| `POST` | `/api/circles/:id/notes` | Required | Confirmed member posts a study note to the circle (`201`). |

---

## 8. Learning Sessions (`/api/sessions`)

Business rules enforced server-side:
- `connection` sessions require an **accepted** connection between participants.
- `circle` sessions require an **active** circle with **>= 3 confirmed members** (`400 CIRCLE_NOT_ACTIVE`).
- Past dates/times (`400 PAST_DATE`), invalid time ordering (`400 INVALID_TIME_RANGE`), and overlapping participant schedules (`409 SESSION_CONFLICT`) are rejected.
- Completing a session uses an atomic conditional update so `Profiles.sessionsCompleted` increments exactly once per participant even under concurrent requests.

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/sessions` | Required | Lists sessions where authenticated user is a participant. Optional `?status=scheduled\|confirmed\|completed\|cancelled`. |
| `POST` | `/api/sessions` | Required | Schedules a `connection` or `circle` session (`topic`, `agenda`, `sessionType`, `connectionId` XOR `circleId`, `scheduledDate`, `startTime`, `endTime`, `durationHours`, `location`). |
| `GET` | `/api/sessions/:id` | Required | Returns session details (participants only; `403` for non-participants). |
| `PATCH` | `/api/sessions/:id/status` | Required | Updates status to `confirmed`, `completed` (optional `completionSummary`), or `cancelled`. |
| `POST` | `/api/sessions/:id/progress` | Required | Records a session progress note (`summary`, `skillsPracticed[]`) (`201`). |

---

## 9. Progress Tracking (`/api/progress`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/progress` | Required | Returns real aggregated metrics (`sessionsCompleted`, `totalLearningHours`, `averagePeerRating`, `ratingsCount`) plus user's skill milestone tracks. |
| `POST` | `/api/progress/tracks` | Required | Creates a new milestone track (`skillName`, `accent`, `milestones[]`) (`201`). |
| `PATCH` | `/api/progress/tracks/:trackId/milestones/:milestoneId` | Required | Toggles milestone `done` boolean and recalculates track completion percentage (`200`). |
| `DELETE` | `/api/progress/tracks/:trackId` | Required | Deletes a skill milestone track (`200`). |

---

## 10. Feedback (`/api/feedback`)

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/feedback` | Required | Lists `{ received, given }` feedback entries for the authenticated user. |
| `POST` | `/api/feedback` | Required | Submits peer review (`sessionId`, `toUserId`, `rating` 1–5, `comment` >= 10 chars) (`201`). Requires `session.status === 'completed'`, both users as participants, `fromUser !== toUser`, and enforces unique `(session, fromUser, toUser)` (`409`). Recalculates recipient `averageRating` and `ratingsCount` in MongoDB. |
