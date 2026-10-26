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
  description?: string | null;
  ingredients: string[];
  restriction_checks: RestrictionCheck[];
  score: number;
  recommendation: Recommendation;
}

export interface MenuAnalysisResponse {
  restaurant_name?: string | null;
  meals: Meal[];
}
