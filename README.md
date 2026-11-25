# Menu AI (TECH 60711)

Web app: upload a restaurant menu (PDF or photo), select dietary restrictions, get ranked meal recommendations.

## Structure

```text
frontend/     # Next.js (React, TypeScript, Tailwind)
mobile/       # Expo pilot (photo + restrictions + results)
backend/
  app/        # FastAPI API (owned by FE/BE)
  AI/         # AI analysis module (teammate) — treated as dependency
```

## Architecture

```text
Browser / Next.js  ┐
Expo mobile        ┼→ FastAPI (/api/analyze-menu) → AI pipeline → JSON
```

The frontend never talks to OpenAI. Secrets stay in backend env vars only (`OPENAI_API_KEY`).

## Backend (local)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
copy .env.example .env
# Edit .env and set OPENAI_API_KEY
uvicorn app.main:app --reload --host 127.0.0.1 --port 8001
```

- Health: `GET http://127.0.0.1:8001/health`
- Analyze: `POST http://127.0.0.1:8001/api/analyze-menu`

> If port 8000 is already used by `backend/AI/api.py`, keep our wrapper on **8001** (recommended).

## Frontend (local)

```powershell
cd frontend
copy .env.example .env.local
npm install
npm run dev
```

Open http://localhost:3000

`NEXT_PUBLIC_API_URL` should point to the FastAPI wrapper (default example: `http://127.0.0.1:8001`).

Also allow CORS origin `http://localhost:3000` (already configured in `backend/app/main.py`).

## Mobile (Expo)

```powershell
cd mobile
copy .env.example .env
npm install
npm start
```

See [`mobile/README.md`](mobile/README.md). For a physical phone, set `EXPO_PUBLIC_API_URL` to your PC LAN IP and start uvicorn with `--host 0.0.0.0`.