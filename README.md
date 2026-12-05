# AIFlow

AI-powered platform that helps users discover AI tools and turn natural-language
goals into executable AI workflows.

> "Tell AIFlow what you want to accomplish, and it figures out the best way to do it."

```
aiflow/
├── web/       # Next.js (TypeScript) frontend
├── backend/   # FastAPI backend
└── README.md
```

## Status

- ✅ **Month 1** — Frontend/backend foundation
- ✅ **Month 2** — Full UI with design system (10 pages)
- ✅ **Month 3** — Real database (SQLAlchemy models, full CRUD, frontend connected to live data)
- ✅ **Month 4** — Authentication (register/login/me wired end-to-end, token persisted, Navbar reflects login state)
- ✅ **Month 5** — Search & filtering (live text search, category filter, and sort on Tools; live search on Explore)
- ✅ **Month 6** — Saved tools & workflows (save/unsave buttons, `/saved` library page, tied to real user accounts)
- ✅ **Month 7** — AI Toolkit: real AI-powered utilities (Grammar Improver, Text Summarizer, Code Explainer) at `/toolkit`. Works out of the box in demo mode (clearly-labeled mock output); set `ANTHROPIC_API_KEY` to switch on real AI output
- ✅ **Month 8** — Workflow Engine: all 5 workflows now run end-to-end for real, each chaining 3-5 AI calls. `lecture-to-quiz` takes pasted notes; `papers-to-presentation`, `meeting-to-action-items`, `video-to-social-posts`, and `resume-to-interview-prep` take pasted text too (a paper, a transcript, a resume + job description) since audio/video/PDF upload isn't built — the AI chains themselves are real
- ✅ **Month 9** — AI Router: `/explore` now takes a plain-language goal and returns a real plan — matching directory tools, the lecture-to-quiz workflow if it fits, and relevant toolkit steps. Works in keyword-matching demo mode by default; real intent-based routing when `ANTHROPIC_API_KEY` is set

## Running it locally

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv venv
source venv/bin/activate      # Windows: venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
python seed_data.py           # populates the database with starter tools
uvicorn main:app --reload --port 8000
```

By default this uses a local SQLite file (`aiflow.db`) so it runs without
installing Postgres. To use real Postgres, set `DATABASE_URL` in `.env`:

```
DATABASE_URL=postgresql://username:password@localhost:5432/aiflow
```

Visit `http://localhost:8000/docs` for interactive API docs.

### 2. Frontend (Next.js)

In a second terminal:

```bash
cd web
npm install
cp .env.local.example .env.local
npm run dev
```

Visit `http://localhost:3000` — Tools, Categories, and Tool detail pages now
pull live data from the backend. If a page shows a connection error, make
sure the backend is running on port 8000.

## API reference (current)

| Method | Path              | Description                                  |
|--------|-------------------|-----------------------------------------------|
| GET    | `/health`         | Health check                                  |
| GET    | `/tools`          | List tools — supports `?category=` and `?q=`  |
| GET    | `/tools/{slug}`   | Get one tool                                  |
| POST   | `/tools`          | Create a tool                                 |
| PUT    | `/tools/{slug}`   | Update a tool                                 |
| DELETE | `/tools/{slug}`   | Delete a tool                                 |
| GET    | `/categories`     | Categories with live tool counts              |
| POST   | `/auth/register`  | Create a user account, returns a token + user  |
| POST   | `/auth/login`     | Log in, returns a token + user                 |
| GET    | `/auth/me`        | Get the current user (requires Bearer token)  |
| GET    | `/saved`          | List current user's saved items (requires auth, optional `?item_type=`) |
| POST   | `/saved`          | Save a tool or workflow (requires auth)        |
| DELETE | `/saved/{type}/{slug}` | Remove a saved item (requires auth)      |
| POST   | `/toolkit/grammar` | Improve grammar/phrasing of `{text}`         |
| POST   | `/toolkit/summarize` | Summarize `{text}` into notes              |
| POST   | `/toolkit/explain-code` | Explain a code snippet in `{text}`       |
| POST   | `/workflows/lecture-to-quiz/run` | Notes → summary, key concepts, flashcards, quiz (4 steps) |
| POST   | `/workflows/papers-to-presentation/run` | Paper text → summary, key findings, presentation outline (3 steps) |
| POST   | `/workflows/meeting-to-action-items/run` | Meeting transcript → summary, decisions, action items (3 steps) |
| POST   | `/workflows/video-to-social-posts/run` | Video transcript → highlights, captions, titles, social posts (4 steps) |
| POST   | `/workflows/resume-to-interview-prep/run` | `{resume, job_description}` → match analysis, missing skills, resume improvements, cover letter, interview questions (5 steps) |
| POST   | `/router/plan` | Given `{goal}`, returns recommended tools, a suggested workflow (if it fits), and useful toolkit steps |

## What's next (per the roadmap)

- Real audio/video/PDF upload — the workflows above currently take pasted
  text as a stand-in for that input.

See the full master documentation for the complete 12-month plan, the AI
Toolkit, Workflow Engine, AI Router, and launch checklist.

## Deploying

Stack: **Vercel** for both the frontend and the backend (as a Python
serverless function), **Neon** for Postgres. No credit card needed for any
of it.

(We tried Render, Hugging Face Spaces, and Railway first — each turned out
to gate free backend hosting behind a paid plan by the time we got there.
`backend/Dockerfile`, `backend/README-space.md`, and `backend/railway.json`
are leftovers from those attempts — harmless to keep, unused by the actual
Vercel deploy, safe to delete if you want to tidy up.)

1. Create a Neon database at https://neon.tech, copy its connection string.
2. Deploy `web/` to Vercel as one project:
   - Root Directory: `web`
   - Environment variable: `NEXT_PUBLIC_API_URL` = your backend's Vercel URL
     (you'll get this in step 3 — come back and set it after)
3. Deploy `backend/` to Vercel as a **second, separate** project (same
   GitHub repo, different Root Directory):
   - Root Directory: `backend`
   - Framework Preset: Other
   - In Settings → Build & Development Settings, override the **Install
     Command** to: `pip install -r requirements-prod.txt` (this is what
     pulls in `psycopg2-binary`, the Postgres driver — it's split out of
     the base `requirements.txt` only to keep local Windows installs
     simple, not because Vercel's Linux build servers have any issue with it)
   - Environment variables: `DATABASE_URL` (from Neon), `SECRET_KEY` (a
     long random string), `CORS_ORIGINS` (your web project's Vercel URL
     from step 2), optionally `ANTHROPIC_API_KEY`
   - Deploy. You'll get a URL like `https://aiflow-backend.vercel.app`
4. Go back to the `web` project's settings and set `NEXT_PUBLIC_API_URL`
   to that backend URL, then redeploy it.
5. Seed the live database once: temporarily set `DATABASE_URL` in your
   local `backend/.env` to the same Neon connection string, run
   `python seed_data.py` from your machine, then clear it back out if you
   want to keep developing against local SQLite.

## Notes

- Never commit `.env` or `.env.local` — only the `.example` versions are
  tracked in git.
- `SECRET_KEY` in `.env` should be set to a real random string before any
  real deployment — there's a dev-only fallback so it still runs without one.
- `CORS_ORIGINS` in `.env` defaults to `http://localhost:3000` for local
  dev — set it to your deployed frontend's URL in production.
