import type { MenuAnalysisResponse } from "@/lib/types";

/** Kept for local UI demos without the backend. Production flow uses the API. */
export const MOCK_ANALYSIS: MenuAnalysisResponse = {
  restaurant_name: "Bistro du Marché",
  menu_language: "fr",
  server_alert: null,
  meals: [
    {
      name: "Salade de quinoa",
      original_name: null,
      description: "Quinoa, avocat, concombre, tomates cerises et vinaigrette",
      ingredients: [
        "quinoa",
        "avocat",
        "concombre",
        "tomates cerises",
        "vinaigrette",
      ],
      restriction_checks: [
        {
          restriction: "vegan",
          status: "PASS",
          reason: "Aucun ingrédient d'origine animale n'est listé.",
        },
        {
          restriction: "gluten_free",
          status: "PASS",
          reason: "Le quinoa est naturellement sans gluten.",
        },
        {
          restriction: "peanuts",
          status: "UNKNOWN",
          reason:
            "La vinaigrette n'est pas détaillée (risque d'allergènes croisés).",
        },
      ],
      recommendation: "VERIFY",
    },
    {
      name: "Saumon grillé",
      original_name: null,
      description: "Saumon, légumes de saison et riz basmati",
      ingredients: ["saumon", "riz", "brocoli", "huile d'olive"],
      restriction_checks: [
        {
          restriction: "dairy_free",
          status: "PASS",
          reason: "Aucun produit laitier n'est indiqué dans la description.",
        },
        {
          restriction: "shellfish",
          status: "FAIL",
          reason:
            "Le saumon est un produit de la mer non compatible avec cette restriction.",
        },
      ],
      recommendation: "NOT_RECOMMENDED",
    },
    {
      name: "Risotto aux champignons",
      original_name: null,
      description: "Riz arborio, champignons, parmesan et beurre",
      ingredients: [
        "riz arborio",
        "champignons",
        "parmesan",
        "beurre",
        "bouillon",
      ],
      restriction_checks: [
        {
          restriction: "dairy_free",
          status: "FAIL",
          reason: "Contient du parmesan et du beurre.",
        },
        {
          restriction: "vegetarian",
          status: "UNKNOWN",
          reason: "Le bouillon pourrait être à base de viande.",
        },
      ],
      recommendation: "NOT_RECOMMENDED",
    },
  ],
};

export const MOCK_ANALYSIS_EMPTY: MenuAnalysisResponse = {
  restaurant_name: "Café sans plat",
  menu_language: "fr",
  server_alert: null,
  meals: [],
};
