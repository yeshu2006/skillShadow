# SkillShadow — AI-Powered Career Development & Skill Verification Platform

SkillShadow is a full-stack MERN web application where candidates prove practical engineering competencies through real coding assignments, automated sandboxed tests, deterministic rubric scoring, and verifiable credentials, while recruiters evaluate candidates based on actual evidence rather than resume keywords alone.

## Tech Stack
- **Frontend:** React 19 (JavaScript), Vite, Plain CSS (`tokens.css` & `global.css`), React Router DOM, Axios, Recharts, Lucide React, Monaco Editor (`@monaco-editor/react`)
- **Backend:** Node.js, Express 5, MongoDB / Mongoose, JWT (`jsonwebtoken`), `bcryptjs`, Multer (`memoryStorage`), `express-validator`, Helmet, CORS, Rate Limiting
- **AI Providers (Backend-only):** Google Gemini API (`@google/genai`, `gemini-2.5-flash` default) with configurable OpenRouter fallback
- **Document Extraction:** `pdf-parse` (PDF) and `mammoth` (DOCX)
- **Testing:** Jest + Supertest + `mongodb-memory-server` (backend), Vitest + React Testing Library (frontend)

---

## Local Setup

### 1. Backend Configuration
```bash
cd backend
npm install
cp .env.example .env
```

Edit `backend/.env`:
- `MONGODB_URI`: Your MongoDB Atlas connection string (or set `USE_IN_MEMORY_DB=true` for local-only development without Atlas/local `mongod`).
- `JWT_SECRET`: A strong random secret string.
- `GEMINI_API_KEY`: Your Google Gemini API key (never placed in `frontend/`).
- `OPENROUTER_API_KEY` (optional): Fallback provider key when Gemini hits rate limits/quota exhaustion.
- `CLIENT_URL=http://localhost:5173`
- `SEED_DEMO_USERS=true` (optional, seeds clearly labeled demo candidate/recruiter accounts and a demo job).

Seed competencies, learning modules, and practical assignments:
```bash
npm run seed
```

Start the backend API (`http://localhost:5000`):
```bash
npm run dev
```

### 2. Frontend Configuration
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`. Vite proxies `/api` requests to `http://localhost:5000` automatically.

---

## Running Automated Tests

### Backend Integration & Security Tests (Jest + Supertest)
```bash
cd backend
npm test
```
Tests cover:
1. Candidate E2E journey (registration, profile claims vs demonstrated separation, skill-gap analysis, roadmap, unexecuted vs executed submissions, rubric scoring, Skill Evidence Graph, credential generation & public verification).
2. Recruiter E2E journey (registration, job & assessment builder, visibility privacy filtering, candidate comparison & comparability flag, pipeline updates).
3. Security checks (401 unauthenticated, 403 cross-role & cross-candidate isolation, job ownership checks, invalid file upload rejection, zero leaked secrets, rate-limit 429 enforcement).
4. AI provider failover (Gemini primary -> OpenRouter fallback on quota exhaustion -> clean error with zero fabricated output when both fail, while deterministic features keep working).

### Frontend Tests & Production Build
```bash
cd frontend
npm test
npm run build
```

---

## Free-Tier Deployment Guide
- **Database:** MongoDB Atlas Free M0 cluster (`MONGODB_URI`).
- **Backend:** Render Free Web Service (`Root Directory: backend`, `Build Command: npm install`, `Start Command: npm start`). Configure environment variables in Render Dashboard (`MONGODB_URI`, `JWT_SECRET`, `CLIENT_URL`, `GEMINI_API_KEY`, etc.). Note: Render free tier sleeps on inactivity and has an ephemeral filesystem, so SkillShadow parses PDF/DOCX uploads directly in memory (`multer.memoryStorage()`).
- **Frontend:** Vercel Hobby (`Root Directory: frontend`, `Build Command: npm run build`, `Output Directory: dist`). Set `VITE_API_URL=https://<your-render-service>.onrender.com/api` and use `frontend/vercel.json` for SPA routing.

## Known Architectural & Browser Limitations
- **Sandbox Execution:** Arbitrary candidate code is never executed inside the Express backend process. Automated JavaScript tests run inside an isolated browser Web Worker sandbox (`frontend/src/utils/sandboxRunner.js`). Full Node.js WebContainers require Cross-Origin Isolation (`COOP`/`COEP`) headers; when unavailable, SkillShadow automatically uses the Web Worker fallback and clearly informs the user. Optional isolated Judge0 CE remote execution can be enabled via `JUDGE0_API_URL`.
- **AI Quotas:** Free-tier Gemini/OpenRouter quotas are subject to provider limits. When providers fail or keys are absent, SkillShadow returns explicit errors without fabricating AI outputs.
- **Credentials:** SkillShadow credentials represent platform-verified practical assessments and are not government-accredited qualifications.
