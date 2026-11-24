from typing import Literal

from pydantic import BaseModel, Field


RestrictionStatus = Literal["PASS", "FAIL", "UNKNOWN"]
Recommendation = Literal["RECOMMENDED", "VERIFY", "NOT_RECOMMENDED"]


class RestrictionCheck(BaseModel):
    restriction: str
    status: RestrictionStatus
    reason: str


class Meal(BaseModel):
    name: str
    description: str | None = None
    ingredients: list[str] = Field(default_factory=list)
    restriction_checks: list[RestrictionCheck] = Field(default_factory=list)
    recommendation: Recommendation


class MenuAnalysisResponse(BaseModel):
    restaurant_name: str | None = None
    meals: list[Meal] = Field(default_factory=list)
