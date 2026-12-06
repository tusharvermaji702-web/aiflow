# AIFlow

**AIFlow is a web platform for discovering AI tools and turning plain-language goals into working AI workflows.**

> Tell AIFlow what you want to accomplish, and it figures out the best way to do it.

**Live demo:** https://aiflow-zufl.vercel.app

---

## What is AIFlow?

There are thousands of AI tools, and most real jobs need several of them chained together: transcribe a lecture, summarize it, pull out the key concepts, then make a quiz. Directories help you *find* tools, but then leave you to do the actual work across a dozen different websites.

AIFlow connects the two halves. You describe what you want in your own words. AIFlow works out which tools fit, suggests or builds a workflow, and lets you run it right there, step by step, in one place.

It brings together five things:

1. **A tool directory.** A searchable, categorised library of AI tools with ratings, pricing, pros and cons.
2. **An AI router.** Describe a goal ("I have lecture notes and want a quiz to study from") and get a plan: matching tools, a ready-made workflow if one fits, and useful toolkit steps.
3. **Ready-made workflows.** Five end-to-end workflows that chain several AI steps and show the result of each step.
4. **A visual workflow builder.** Create your own workflows from blocks, run them, save them to your account, and duplicate them.
5. **Utilities.** Twenty-one everyday tools (PDF, image, audio, text and colour tools, and OCR) that run entirely in your browser.

---

## Features

### Tool directory
- Browse every tool, or filter by category (Audio, Text, Image, Documents, Coding).
- Live text search across names and descriptions, with sorting by rating or name.
- A detail page for each tool with its description, pricing, tags, pros, cons and rating.
- Save any tool to your personal library.

### AI router (Explore page)
Type a goal in plain language. AIFlow returns:
- the directory tools that fit the job,
- a suggested workflow when one of the built-in workflows matches,
- the toolkit steps that would help.

### AI toolkit
Three single-purpose tools: **Grammar Improver**, **Text Summarizer** and **Code Explainer**.

### Ready-made workflows
Each workflow chains several AI steps and shows every step's output:

| Workflow | Input | Steps produced |
|---|---|---|
| Lecture to Quiz | Lecture or study notes | Summary, key concepts, flashcards, quiz |
| Papers to Presentation | Paper text | Summary, key findings, presentation outline |
| Meeting to Action Items | Meeting transcript | Summary, decisions, action items |
| Video to Social Posts | Video transcript | Highlights, captions, titles, social posts |
| Resume to Interview Prep | Resume and job description | Match analysis, missing skills, resume improvements, cover letter, interview questions |

### Visual workflow builder
Build a workflow as an ordered chain of blocks:

- **Input**: where your pasted text enters.
- **AI**: summarize, key concepts, flashcards, quiz, fix grammar, action items, decisions, highlights, captions, titles, social posts, presentation outline, explain code.
- **Processing**: clean up spacing, keep the first N sentences, remove duplicate lines.
- **Condition**: continue only if the text has at least N words.
- **Output**: show every step, or only the last one.

You can reorder, duplicate and remove blocks, run the chain on your own text, and (when logged in) save, reopen, duplicate and delete workflows. You can also describe a goal ("turn my meeting notes into action items") and AIFlow sets up the blocks for you.

### Utilities
Everything below runs locally in the browser. Files are never uploaded.

| Group | Tools |
|---|---|
| Text and developer | Age Calculator, Case Converter, Base64 Encoder/Decoder, JSON Formatter, Diff Checker |
| Colour | Colour Picker, Colour Inverter |
| Images | Resizer, Cropper, Converter (PNG/JPG/WebP), Compress, Metadata Viewer, Metadata Remover, Image to Text (OCR) |
| PDF and files | Merge PDF, Extract PDF Pages, Images to PDF, Files to ZIP |
| Audio | Audio Converter, Audio Trimmer, Extract Audio from Video |

### Accounts
Sign up and log in to save tools and workflows to your own library and to keep your built workflows. Passwords are hashed with bcrypt and sessions use signed JWT tokens.

---

## How the AI works (demo mode and real AI)

Every AI feature has two modes:

- **Demo mode (default, no API key needed).** A rule-based engine builds results from your own text using sentence splitting, keyword frequency and pattern matching. For example, it turns your sentences into fill-in-the-blank quiz questions and finds "Name will do X by Friday" patterns for action items. It is **not** real AI, and every result is clearly labelled as demo output.
- **Real AI.** Set `ANTHROPIC_API_KEY` on the backend and every AI feature switches to real model calls automatically. No code change is needed.

This keeps the whole project usable and free to run, while making it a one-setting change to get genuine AI output.

---

## Tech stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 14 (App Router), React 18, TypeScript, custom CSS design system |
| Backend | FastAPI, Pydantic, SQLAlchemy 2, Uvicorn |
| Database | SQLite for local development, PostgreSQL (Neon) in production |
| Auth | bcrypt password hashing, JWT (python-jose) |
| Browser utilities | Canvas and Web Audio APIs, `pdf-lib`, `jszip`, `tesseract.js` |
| Hosting | Vercel (frontend and backend as a Python serverless function), Neon (database) |

---

## Project structure

```
aiflow/
├── web/                      Next.js frontend
│   ├── app/                  Pages: tools, explore, toolkit, workflows,
│   │                         builder, utilities, saved, login, signup, ...
│   ├── components/           Navbar, Footer, shared utility components
│   └── lib/                  API clients, auth context, file helpers
├── backend/                  FastAPI backend
│   ├── main.py               API routes
│   ├── models.py             Database models
│   ├── ai_toolkit.py         AI functions (real AI + demo fallback) and the router
│   ├── demo_engine.py        Rule-based demo engine
│   ├── builder.py            Workflow builder engine
│   ├── auth.py               Password hashing and tokens
│   └── seed_data.py          Starter tools for the directory
└── README.md
```

---

## Running it locally

You need Python 3.10+ and Node.js 18+.

### 1. Backend

```bash
cd backend
python -m venv venv
venv\Scripts\activate          # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
copy .env.example .env         # macOS/Linux: cp .env.example .env
python seed_data.py            # fills the directory with starter tools
uvicorn main:app --reload --port 8000
```

Interactive API docs are at http://localhost:8000/docs. By default the backend uses a local SQLite file, so no database setup is needed.

### 2. Frontend

In a second terminal:

```bash
cd web
copy .env.local.example .env.local     # macOS/Linux: cp .env.local.example .env.local
npm install
npm run dev
```

Open http://localhost:3000.

### Environment variables

**Backend (`backend/.env`)**

| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Postgres connection string. Leave empty to use local SQLite. |
| `SECRET_KEY` | Long random string used to sign login tokens. Set it in production. |
| `ANTHROPIC_API_KEY` | Optional. Turns on real AI instead of demo mode. |
| `CORS_ORIGINS` | Comma-separated list of frontend URLs allowed to call the API. Defaults to `http://localhost:3000`. |

**Frontend (`web/.env.local`)**

| Variable | Purpose |
|---|---|
| `NEXT_PUBLIC_API_URL` | Base URL of the backend. Defaults to `http://localhost:8000`. |

Never commit `.env` or `.env.local`. Only the `.example` files are tracked.

---

## API reference

Interactive docs: `/docs` on the running backend.

| Area | Method and path | Description |
|---|---|---|
| Health | `GET /health` | Health check |
| Tools | `GET /tools` | List tools (`?category=`, `?q=`) |
| | `GET /tools/{slug}` | One tool |
| | `POST /tools`, `PUT /tools/{slug}`, `DELETE /tools/{slug}` | Create, update, delete |
| | `GET /categories` | Categories with live tool counts |
| Auth | `POST /auth/register`, `POST /auth/login` | Create an account or log in (returns a token) |
| | `GET /auth/me` | Current user (Bearer token) |
| Saved | `GET /saved`, `POST /saved`, `DELETE /saved/{type}/{slug}` | Save tools and workflows (auth required) |
| Toolkit | `POST /toolkit/grammar`, `/toolkit/summarize`, `/toolkit/explain-code` | Single AI tools, body `{text}` |
| Workflows | `POST /workflows/{name}/run` | Run a ready-made workflow: `lecture-to-quiz`, `papers-to-presentation`, `meeting-to-action-items`, `video-to-social-posts`, `resume-to-interview-prep` |
| Router | `POST /router/plan` | Body `{goal}`; returns matching tools, a suggested workflow and toolkit steps |
| Builder | `POST /builder/run` | Run a list of blocks on some text |
| | `POST /builder/generate` | Turn a plain-language goal into blocks |
| | `GET/POST /my-workflows`, `PUT/DELETE /my-workflows/{id}`, `POST /my-workflows/{id}/duplicate` | Save and manage your own workflows (auth required) |

---

## Deploying

The project runs on free tiers: **Vercel** hosts both the frontend and the backend (as two separate projects from the same repo), and **Neon** hosts the Postgres database.

1. **Database.** Create a project at https://neon.tech and copy its connection string.
2. **Backend project on Vercel.** Import the repo and set:
   - Root Directory: `backend`
   - Install Command (override): `pip install -r requirements-prod.txt`
   - Environment variables: `DATABASE_URL` (from Neon), `SECRET_KEY`, `CORS_ORIGINS` (the frontend URL, with no trailing slash), and optionally `ANTHROPIC_API_KEY`
3. **Frontend project on Vercel.** Import the same repo and set:
   - Root Directory: `web`
   - Environment variable: `NEXT_PUBLIC_API_URL` = the backend URL, with no trailing slash
4. **Seed the database once.** Put the Neon connection string in a local `backend/.env`, run `python seed_data.py`, then clear it again.
5. Push to `main`. Vercel redeploys automatically on every push.

Note that `NEXT_PUBLIC_` values are baked in at build time, so redeploy the frontend after changing `NEXT_PUBLIC_API_URL`.

---

## Known limitations

- AI features use the rule-based demo engine until an `ANTHROPIC_API_KEY` is set. Demo output is useful for trying the flow, but it does not understand meaning the way a real model does.
- Ready-made workflows take pasted text. Audio, video and PDF input for them is not built.
- OCR works best on clear, printed text and does not preserve table layout.
- The audio tools output WAV files.
- There is no rate limiting yet, so a public deployment should add it before heavy use.

---

## Author

Built by **Tushar Verma**, B.Tech CSE, Amity University, Noida.
