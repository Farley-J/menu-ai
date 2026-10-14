# Menu AI (TECH 60711)

Web app: upload a restaurant menu PDF, select dietary restrictions, get ranked meal recommendations.

## Structure

```text
frontend/   # Next.js (React, TypeScript, Tailwind)
backend/    # FastAPI (Python)
```

## Local development

Apps are developed independently for now.

- Frontend: see `frontend/` once Next.js is initialized (Phase B)
- Backend: see `backend/` once FastAPI is initialized (Phase C)

## Architecture

```text
Browser / Next.js → FastAPI → AI analysis module → JSON response
```

The frontend never talks to AI providers directly. Secrets stay in backend env vars only.
