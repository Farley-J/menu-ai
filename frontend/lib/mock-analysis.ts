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
          reason:
            "La vinaigrette n'est pas détaillée (risque d'allergènes croisés).",
        },
      ],
      score: 72,
      recommendation: "VERIFY",
    },
  ],
};

/** Used to demo the "no meals found" UI state. */
export const MOCK_ANALYSIS_EMPTY: MenuAnalysisResponse = {
  restaurant_name: "Café sans plat",
  meals: [],
};

/**
 * Temporary demo router (NOT real AI logic).
 *
 * Today we fake outcomes from the PDF *filename* only, so every UI state
 * can be tested without a backend:
 * - name contains "error" → analysis failed → /error-analysis
 * - name contains "empty" → analysis OK, but 0 meals → /results (empty)
 * - otherwise            → analysis OK with mock meals → /results
 *
 * Later, FastAPI will decide this from the real PDF + restrictions.
 */
export function getMockOutcome(fileName: string): {
  kind: "success" | "empty" | "error";
  analysis?: MenuAnalysisResponse;
  errorMessage?: string;
} {
  const lower = fileName.toLowerCase();

  if (lower.includes("error")) {
    return {
      kind: "error",
      errorMessage:
        "Le fichier n’a pas pu être lu correctement, ou le service d’analyse est indisponible. Ce n’est pas un problème de restrictions alimentaires.",
    };
  }

  if (lower.includes("empty")) {
    return { kind: "empty", analysis: MOCK_ANALYSIS_EMPTY };
  }

  return { kind: "success", analysis: MOCK_ANALYSIS };
}

export function wait(ms: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
}
