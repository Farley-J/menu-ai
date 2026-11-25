"""Categorie interne de tri, retiree du JSON public."""
from typing import Literal
from pydantic import BaseModel, ConfigDict, Field


class StrictModel(BaseModel):
    model_config = ConfigDict(extra='forbid')


class RestrictionCheck(StrictModel):
    restriction: str
    status: Literal['PASS', 'FAIL', 'UNKNOWN']
    trigger: str | None = Field(description='Aliment en cause pour FAIL/UNKNOWN ; null pour PASS. Ne pas inventer sa presence.')
    reason: str = Field(min_length=1, max_length=200)


class Meal(StrictModel):
    category: Literal['main', 'starter', 'dessert', 'set_menu', 'side', 'drink', 'other', 'option']
    section: str | None
    included_dishes: list[str] = Field(description='Titres exacts de plats explicitement inclus, pas de simples ingredients ni de choix alternatifs.')
    name: str = Field(min_length=1, description='Titre du plat en francais.')
    original_name: str | None = Field(
        default=None,
        description='Titre exact sur le menu source (langue d’origine). null si deja en francais.',
    )
    description: str | None
    ingredients: list[str] = Field(description='Tous les aliments ecrits, herbes/epices incluses ; pas de recettes deduites ni de titres de plats composants.')
    restriction_checks: list[RestrictionCheck]


class Menu(StrictModel):
    restaurant_name: str | None
    meals: list[Meal]
