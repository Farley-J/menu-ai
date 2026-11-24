"""Menu AI backend — owns HTTP API; AI module stays an external dependency."""

from __future__ import annotations

import json
import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from app.schemas.menu import MenuAnalysisResponse
from app.services.ai_service import (
    AiServiceError,
    analyze_menu,
    get_restriction_catalog,
)

ROOT = Path(__file__).resolve().parents[1]
load_dotenv(ROOT / ".env", override=True)

app = FastAPI(title="Menu AI Backend", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
    expose_headers=[
        "X-Api-Calls",
        "X-Input-Tokens",
        "X-Output-Tokens",
    ],
)


@app.get("/health")
def health():
    has_key = bool(os.environ.get("OPENAI_API_KEY", "").strip())
    return {"status": "ok", "openai_configured": has_key}


@app.get("/api/restrictions")
def restrictions_catalog():
    return get_restriction_catalog()


@app.post("/api/analyze-menu", response_model=MenuAnalysisResponse)
async def analyze_menu_endpoint(
    file: UploadFile = File(...),
    restrictions: str = Form(...),
):
    if not os.environ.get("OPENAI_API_KEY", "").strip():
        raise HTTPException(
            status_code=503,
            detail="Clé API OpenAI manquante sur le serveur.",
        )

    catalog = get_restriction_catalog()
    try:
        parsed = json.loads(restrictions)
        if not isinstance(parsed, list) or not parsed:
            raise ValueError("Les restrictions doivent être une liste non vide.")
        restriction_ids = [str(item) for item in parsed]
        unknown = [item for item in restriction_ids if item not in catalog]
        if unknown:
            raise ValueError(
                "Restrictions invalides : "
                + ", ".join(unknown)
                + ". Utilise les identifiants du catalogue."
            )
    except (json.JSONDecodeError, ValueError) as error:
        raise HTTPException(status_code=422, detail=str(error)) from error

    data = await file.read()
    filename = file.filename or "menu.pdf"

    try:
        return analyze_menu(data, filename, restriction_ids)
    except AiServiceError as error:
        raise HTTPException(
            status_code=error.status_code,
            detail={"message": error.message, "diagnostics": error.diagnostics},
        ) from error
