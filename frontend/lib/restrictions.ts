/** Restriction IDs must match backend/AI/settings.py */
export const RESTRICTIONS = [
  { id: "dairy_free", label: "Sans lactose / sans produits laitiers" },
  { id: "gluten_free", label: "Sans gluten" },
  { id: "peanuts", label: "Allergie aux arachides" },
  { id: "tree_nuts", label: "Allergie aux noix" },
  { id: "shellfish", label: "Allergie aux fruits de mer" },
  { id: "vegetarian", label: "Végétarien" },
  { id: "vegan", label: "Végane" },
  { id: "pork_free", label: "Sans porc" },
] as const;

export type RestrictionId = (typeof RESTRICTIONS)[number]["id"];
