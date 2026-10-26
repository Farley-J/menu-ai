import type { MenuAnalysisResponse } from "@/lib/types";

/** Fake analysis result used until the FastAPI backend is connected. */
export const MOCK_ANALYSIS: MenuAnalysisResponse = {
  restaurant_name: "Bistro du Marché",
  meals: [
    {
      name: "Saumon grillé",
      description: "Saumon, légumes de saison et riz basmati",
      ingredients: ["saumon", "riz", "brocoli", "huile d'olive"],
      restriction_checks: [
        {
          restriction: "dairy_free",
          status: "PASS",
          reason: "Aucun produit laitier n'est indiqué dans la description.",
        },
        {
          restriction: "gluten_free",
          status: "UNKNOWN",
          reason:
            "Le menu ne précise pas si des sauces contenant du gluten sont utilisées.",
        },
      ],
      score: 85,
      recommendation: "RECOMMENDED",
    },
    {
      name: "Risotto aux champignons",
      description: "Riz arborio, champignons, parmesan et beurre",
      ingredients: ["riz arborio", "champignons", "parmesan", "beurre", "bouillon"],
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
      score: 35,
      recommendation: "NOT_RECOMMENDED",
    },
    {
      name: "Salade de quinoa",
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
          restriction: "peanut_allergy",
          status: "UNKNOWN",
          reason: "La vinaigrette n'est pas détaillée (risque d'allergènes croisés).",
        },
      ],
      score: 72,
      recommendation: "VERIFY",
    },
  ],
};
