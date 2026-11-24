"""Derive recommendation from AI restriction checks (app-owned logic)."""

from __future__ import annotations


_RECOMMENDATION_RANK = {
    "RECOMMENDED": 0,
    "VERIFY": 1,
    "NOT_RECOMMENDED": 2,
}


def derive_recommendation(checks: list[dict]) -> str:
    if not checks:
        return "VERIFY"

    statuses = [str(check.get("status", "UNKNOWN")) for check in checks]
    fails = statuses.count("FAIL")
    unknowns = statuses.count("UNKNOWN")

    if fails > 0:
        return "NOT_RECOMMENDED"
    if unknowns > 0:
        return "VERIFY"
    return "RECOMMENDED"


def recommendation_sort_key(recommendation: str) -> int:
    return _RECOMMENDATION_RANK.get(recommendation, 99)
