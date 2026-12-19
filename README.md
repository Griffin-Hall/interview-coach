# AI Interview Coach

**Live: [griffin-hall.github.io/interview-coach](https://griffin-hall.github.io/interview-coach/)** · **[Watch the 73-second demo](docs/demo.mp4)**

![AI Interview Coach home page](docs/home.png)

- Practice interview questions for customer support, technical support or behavioral roles, or paste a job posting for role-specific questions. Answer by typing or speaking.
- Every answer gets a score out of 100 on structure, specifics, impact and relevance, plus a short debrief: what to fix next, what to keep and the follow-up an interviewer would ask.
- Retry a question to see how much you improved, get a stronger rewrite of your answer, and track your scores over time. History stays in your browser.

![Debrief after an answer](docs/debrief.png)

## Features
- Hands-free mode: questions are read aloud and the mic opens when the reading ends
- Speech-to-text in every browser (live in Chrome, Edge and Safari; recorded and transcribed elsewhere)
- Delivery stats: word count, pace, filler words and a 2-minute answer timer
- Progress chart, session summary and export to PDF or Markdown
- Safeguards for the OpenAI key: rate limits, daily spending caps, and the key stays on the server

## Tech Stack
- Frontend: React 19, TypeScript, Vite, plain CSS
- Backend: Node.js, Express, TypeScript
- Deployment: GitHub Pages (frontend) + Render (backend)

## Project Structure
```text
interview-coach/
|-- backend/
|   |-- src/
|   |-- .env.example
|   `-- package.json
|-- frontend/
|   |-- src/
|   |-- .env.example
|   `-- package.json
|-- .github/workflows/deploy.yml
|-- render.yaml
`-- README.md
```

## Local Development

### Prerequisites
- Node.js 20.19+
- npm

### 1) Install dependencies
```bash
cd backend
npm install

cd ../frontend
npm install
```

### 2) Configure environment variables
Backend (`backend/.env`):
```env
PORT=3001
CORS_ALLOWED_ORIGIN=http://localhost:5173
OPENAI_API_KEY=
OPENAI_MODEL=gpt-6-luna
# Optional daily caps on calls that use the OpenAI key (defaults shown)
AI_DAILY_LIMIT=300
TTS_DAILY_LIMIT=100
```

Frontend (`frontend/.env`):
```env
VITE_API_URL=http://localhost:3001/api
```

### 3) Run
```bash
# Terminal 1
cd backend
npm run dev

# Terminal 2
cd frontend
npm run dev
```

App URL: `http://localhost:5173`

## Production Deployment

### Backend on Render
1. In Render, create a new **Blueprint** service from this repo root so Render reads `render.yaml`.
2. Confirm service settings:
- Root directory: `backend`
- Build command: `npm ci && npm run build`
- Start command: `npm start`
- Health check path: `/api/health`
3. Set environment variables in Render:
- `NODE_ENV=production`
- `CORS_ALLOWED_ORIGIN=https://griffin-hall.github.io`
- `OPENAI_API_KEY=<your-key>`
- `OPENAI_MODEL=gpt-6-luna` (optional override)
4. Deploy and copy the service URL, for example:
- `https://interview-coach-api.onrender.com`

### Frontend on GitHub Pages
1. In GitHub repo settings, go to **Settings > Secrets and variables > Actions > Variables**.
2. Create repository variable:
- `VITE_API_URL=https://<your-render-service>.onrender.com/api`
3. In **Settings > Pages**, set Source to **GitHub Actions**.
4. Push to `master` (or `main`) to trigger `.github/workflows/deploy.yml`.
5. Frontend will be available at:
- `https://griffin-hall.github.io/interview-coach/`

## OpenAI Behavior
- If `OPENAI_API_KEY` is set, the backend asks OpenAI (`gpt-6-luna` by default, with `reasoning_effort` set to `none`) to analyze answers and score them.
- Each answer is scored 1-5 on four criteria (structure, specifics, impact, relevance). The server, not the model, turns these into an overall score out of 100.
- Output is validated against `{ scores, strengths, gaps, followUp }`; scores are clamped to 1-5.
- If OpenAI fails, or the daily cap is reached, the backend falls back to built-in rule-based coaching and scoring.

## Cost Safeguards
- Per-visitor rate limits: 30 analyses, 8 custom question sets, 30 read-alouds, 15 stronger answers and 20 transcriptions per 10 minutes, plus 120 API requests a minute overall.
- Daily caps on OpenAI calls: `AI_DAILY_LIMIT` (analysis, custom questions and stronger answers, default 300), `TTS_DAILY_LIMIT` (read-aloud, default 100) and `TRANSCRIBE_DAILY_LIMIT` (voice transcription, default 100). Caps reset at midnight UTC and on restart.
- Length limits: answers 4,000 characters, questions 600, job descriptions 8,000; JSON bodies 64 KB; audio uploads 6 MB (recordings stop at 4 minutes).

## Questions
- 20 questions per track (60 in total) in `backend/src/data/questions.ts`.
- Each session draws a random set of 10, chosen by a seed the frontend sends.

## API Endpoints
- `GET /api/health`
- `GET /api/questions?category=<cs_ops|tech_support|behavioral>&lastId=<optional>&seed=<optional>`
- `GET /api/questions/categories`
- `POST /api/questions/custom`
- `POST /api/analyze-answer`
- `GET /api/speech/voices`
- `POST /api/speech`
- `POST /api/improve-answer` (rewrite an answer; placeholders instead of invented facts)
- `POST /api/transcribe` (audio body; used for voice input in browsers without speech recognition)

Interview history is saved in the browser (localStorage), not on the server.

## Troubleshooting

### GitHub Pages deploy fails with missing API URL
- Symptom: workflow build step errors with `VITE_API_URL repository variable is not set`.
- Fix: set repository variable `VITE_API_URL` to your Render API URL ending in `/api`.

### Browser gets CORS errors from backend
- Symptom: requests blocked from `griffin-hall.github.io`.
- Fix: in Render, set `CORS_ALLOWED_ORIGIN=https://griffin-hall.github.io`.
- Note: production backend intentionally rejects other origins.

### OpenAI key set but responses still look mock-like
- Symptom: generic fallback-style responses.
- Fixes:
  - Verify Render has valid `OPENAI_API_KEY`.
  - Check Render logs for OpenAI request/auth errors.
  - Confirm `OPENAI_MODEL` is valid for your account.

### History is missing
- History is saved per browser. It won't appear in a different browser, in private mode, or after clearing site data.

## Scripts

Backend:
```bash
npm run dev
npm run build
npm start
npm test
```

Frontend:
```bash
npm run dev
npm run build
npm run preview
npm run test:e2e   # Playwright: real frontend + backend, built-in scoring (no OpenAI key needed)
```
