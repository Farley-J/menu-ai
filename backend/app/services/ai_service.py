"""Bridge to the teammate AI module (backend/AI). Do not put OpenAI calls here."""

from __future__ import annotations

import sys
from pathlib import Path
from tempfile import TemporaryDirectory
from uuid import uuid4

from openai import OpenAI

from app.schemas.menu import MenuAnalysisResponse
from app.services.scoring import derive_recommendation, recommendation_sort_key

AI_DIR = Path(__file__).resolve().parents[2] / "AI"
if str(AI_DIR) not in sys.path:
    sys.path.insert(0, str(AI_DIR))

from core import AnalysisError, select_restrictions  # noqa: E402
from pipeline import analyze_file_fast  # noqa: E402
from settings import MAX_BYTES, RESTRICTIONS  # noqa: E402


ALLOWED_SUFFIXES = {".pdf", ".jpg", ".jpeg", ".png", ".webp"}

# Messages AI module (souvent sans accents) → formulations FR pour l’interface.
_AI_MESSAGE_FR = {
    "Appel API impossible. Verifie cle, quota et connexion ; aucune relance automatique.": (
        "Appel à l’API impossible. Vérifie la clé, le quota et la connexion."
    ),
    "Selection invalide : utilise les identifiants du catalogue.": (
        "Sélection invalide : utilise les identifiants du catalogue."
    ),
    "Reponse incomplete ; aucun resultat global sauvegarde. Les appels effectues peuvent etre factures.": (
        "Réponse incomplète ; aucun résultat global sauvegardé."
    ),
    "Reponse refusee par le modele.": "Réponse refusée par le modèle.",
    "Reponse JSON invalide.": "Réponse JSON invalide.",
    "Conflit ou doute vide/trop long. Reponse brute conservee ; aucune relance automatique.": (
        "Conflit ou doute dans la réponse. Aucune relance automatique."
    ),
}


def _to_user_message(message: str) -> str:
    return _AI_MESSAGE_FR.get(message, message)


class AiServiceError(Exception):
    def __init__(self, message: str, *, status_code: int = 502, diagnostics: dict | None = None):
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.diagnostics = diagnostics or {}


def get_restriction_catalog() -> dict[str, str]:
    return dict(RESTRICTIONS)


def _normalize_public_meal(raw_meal: dict) -> dict:
    checks = []
    for check in raw_meal.get("restriction_checks") or []:
        checks.append(
            {
                "restriction": check.get("restriction", ""),
                "status": check.get("status", "UNKNOWN"),
                "reason": check.get("reason") or "Aucune justification fournie.",
            }
        )

    recommendation = derive_recommendation(checks)

    original_name = raw_meal.get("original_name")
    if not isinstance(original_name, str) or not original_name.strip():
        original_name = None
    else:
        original_name = original_name.strip()

    return {
        "name": raw_meal.get("name") or "Plat sans nom",
        "original_name": original_name,
        "description": raw_meal.get("description"),
        "ingredients": list(raw_meal.get("ingredients") or []),
        "restriction_checks": checks,
        "recommendation": recommendation,
    }


def _normalize_menu_language(value: object) -> str | None:
    if not isinstance(value, str):
        return None
    lang = value.strip().lower()
    if len(lang) != 2 or not lang.isalpha():
        return None
    return lang


def to_menu_analysis(raw: dict) -> MenuAnalysisResponse:
    meals = [_normalize_public_meal(meal) for meal in raw.get("meals") or []]
    meals.sort(key=lambda meal: recommendation_sort_key(meal["recommendation"]))
    menu_language = _normalize_menu_language(raw.get("menu_language"))
    server_alert = raw.get("server_alert")
    if not isinstance(server_alert, str) or not server_alert.strip():
        server_alert = None
    elif menu_language in (None, "fr", "en"):
        # Safety net: never surface a server card for FR/EN menus.
        server_alert = None
    else:
        server_alert = server_alert.strip()

    return MenuAnalysisResponse(
        restaurant_name=raw.get("restaurant_name"),
        menu_language=menu_language,
        server_alert=server_alert,
        meals=meals,
    )


def analyze_menu(file_bytes: bytes, filename: str, restrictions: list[str]) -> MenuAnalysisResponse:
    if not file_bytes:
        raise AiServiceError("Fichier vide.", status_code=422)
    if len(file_bytes) > MAX_BYTES:
        raise AiServiceError("Fichier supérieur à 20 Mo.", status_code=422)

    suffix = Path(filename).suffix.lower()
    if suffix not in ALLOWED_SUFFIXES:
        raise AiServiceError(
            "Format attendu : PDF, JPG, PNG ou WEBP.",
            status_code=422,
        )

    try:
        selected = select_restrictions(restrictions)
    except (AnalysisError, ValueError) as error:
        raise AiServiceError(_to_user_message(str(error)), status_code=422) from error

    safe_name = Path(filename.replace("\\", "/")).name or f"menu{suffix}"

    try:
        client = OpenAI(timeout=600.0, max_retries=0)
    except Exception as error:  # noqa: BLE001
        raise AiServiceError(
            "Impossible d’initialiser le client OpenAI. Vérifie la clé API.",
            status_code=503,
        ) from error

    run_dir = AI_DIR / "analyses" / uuid4().hex

    try:
        with TemporaryDirectory() as directory:
            path = Path(directory) / safe_name
            path.write_bytes(file_bytes)
            raw, _usage = analyze_file_fast(
                path,
                selected,
                client=client,
                cache_dir=run_dir / "cache",
            )
    except AnalysisError as error:
        raise AiServiceError(
            _to_user_message(str(error)),
            status_code=502,
            diagnostics=getattr(error, "diagnostics", {}) or {},
        ) from error
    except Exception as error:  # noqa: BLE001
        raise AiServiceError(
            "Échec inattendu de l’analyse. Réessaie plus tard.",
            status_code=502,
        ) from error
    finally:
        client.close()

    return to_menu_analysis(raw if isinstance(raw, dict) else {})
