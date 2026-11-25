import type { RestrictionId } from "@/lib/restrictions";

export type PitchProfile = {
  id: string;
  name: string;
  subtitle: string;
  restrictionIds: RestrictionId[];
};

/** Personas simulés pour le pitch (pas de comptes réels). */
export const PITCH_PROFILES: PitchProfile[] = [
  {
    id: "sophie",
    name: "Sophie",
    subtitle: "Arachides + lactose",
    restrictionIds: ["peanuts", "dairy_free"],
  },
  {
    id: "enfant-gluten",
    name: "Enfant - sans gluten",
    subtitle: "Maladie cœliaque",
    restrictionIds: ["gluten_free"],
  },
  {
    id: "enfant-noix",
    name: "Enfant - sans noix",
    subtitle: "Allergie aux noix",
    restrictionIds: ["tree_nuts"],
  },
];

export function getPitchProfile(id: string | null): PitchProfile | null {
  if (!id) {
    return null;
  }
  return PITCH_PROFILES.find((profile) => profile.id === id) ?? null;
}

export type PitchPlan = {
  id: string;
  name: string;
  priceLabel: string;
  periodLabel: string;
  persona: string;
  features: string[];
};

/** Offres freemium du document vision (vitrine pitch, pas de paiement). */
export const PITCH_PLANS: PitchPlan[] = [
  {
    id: "discovery",
    name: "Offre Découverte",
    priceLabel: "Gratuit",
    periodLabel: "jusqu’à 3 analyses / mois",
    persona: "Usage ponctuel",
    features: [
      "Jusqu’à 3 analyses de menus par mois (photo ou PDF)",
      "Sélection manuelle parmi les 8 restrictions",
      "3 niveaux de recommandation et explications de base",
    ],
  },
  {
    id: "travel",
    name: "Pass Voyage",
    priceLabel: "11,99 $",
    periodLabel: "forfait 14 jours",
    persona: "Séjours et déplacements",
    features: [
      "Analyses illimitées pendant le voyage",
      "Carte d’alerte traduite pour le serveur",
      "Filtrage des plats personnalisables et formules",
    ],
  },
  {
    id: "menusafe",
    name: "MenuSafe Pass",
    priceLabel: "6,99 $",
    periodLabel: "par mois",
    persona: "Usage récurrent",
    features: [
      "Analyses illimitées toute l’année",
      "Profils multi-membres activables en un clic",
      "Carte d’alerte serveur multilingue",
      "Historique des restaurants et plats validés",
    ],
  },
];

export type PitchRestaurant = {
  id: string;
  name: string;
  city: string;
  lastVisited: string;
  favorite: boolean;
  note: string;
};

/** Historique / favoris simulés (pitch). */
export const PITCH_RESTAURANTS: PitchRestaurant[] = [
  {
    id: "bistro-marche",
    name: "Bistro du Marché",
    city: "Montréal",
    lastVisited: "2026-03-12",
    favorite: true,
    note: "Validé sans arachides et sans lactose",
  },
  {
    id: "casa-luna",
    name: "Casa Luna",
    city: "Barcelona",
    lastVisited: "2026-02-28",
    favorite: true,
    note: "Carte claire — plusieurs options sans fruits de mer",
  },
  {
    id: "sakura",
    name: "Sakura Kitchen",
    city: "Tokyo",
    lastVisited: "2026-01-15",
    favorite: false,
    note: "À revérifier : sauces non détaillées",
  },
  {
    id: "vert-jardin",
    name: "Vert Jardin",
    city: "Lyon",
    lastVisited: "2025-12-03",
    favorite: false,
    note: "Bon choix végane pour Léa",
  },
];

export type PitchSavedMeal = {
  id: string;
  name: string;
  restaurantName: string;
  restrictions: RestrictionId[];
  savedAt: string;
};

/** Plats sauvegardés simulés (pitch). */
export const PITCH_SAVED_MEALS: PitchSavedMeal[] = [
  {
    id: "quinoa",
    name: "Salade de quinoa",
    restaurantName: "Bistro du Marché",
    restrictions: ["vegan", "gluten_free"],
    savedAt: "2026-03-12",
  },
  {
    id: "paella-veg",
    name: "Paella de légumes",
    restaurantName: "Casa Luna",
    restrictions: ["vegetarian", "shellfish"],
    savedAt: "2026-02-28",
  },
  {
    id: "tofu-teriyaki",
    name: "Tofu teriyaki",
    restaurantName: "Sakura Kitchen",
    restrictions: ["vegan", "peanuts"],
    savedAt: "2026-01-15",
  },
  {
    id: "bowl-legumes",
    name: "Bowl de légumes rôtis",
    restaurantName: "Vert Jardin",
    restrictions: ["vegan", "dairy_free"],
    savedAt: "2025-12-03",
  },
];
