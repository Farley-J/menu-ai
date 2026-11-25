export type RestrictionStatus = "PASS" | "FAIL" | "UNKNOWN";

export type Recommendation =
  | "RECOMMENDED"
  | "VERIFY"
  | "NOT_RECOMMENDED";

export interface RestrictionCheck {
  restriction: string;
  status: RestrictionStatus;
  reason: string;
}

export interface Meal {
  name: string;
  original_name?: string | null;
  description?: string | null;
  ingredients: string[];
  restriction_checks: RestrictionCheck[];
  recommendation: Recommendation;
}

export interface MenuAnalysisResponse {
  restaurant_name?: string | null;
  menu_language?: string | null;
  server_alert?: string | null;
  meals: Meal[];
}
