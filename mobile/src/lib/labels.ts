import type { Recommendation, RestrictionStatus } from "./types";
import { RESTRICTIONS } from "./restrictions";

const restrictionLabelById = Object.fromEntries(
  RESTRICTIONS.map((item) => [item.id, item.label]),
);

export function restrictionLabel(id: string): string {
  return restrictionLabelById[id] ?? id;
}

export function statusLabel(status: RestrictionStatus): string {
  switch (status) {
    case "PASS":
      return "Conforme";
    case "FAIL":
      return "Non conforme";
    case "UNKNOWN":
      return "À vérifier";
  }
}

export function recommendationLabel(recommendation: Recommendation): string {
  switch (recommendation) {
    case "RECOMMENDED":
      return "Respecte les restrictions";
    case "VERIFY":
      return "À vérifier auprès du restaurant";
    case "NOT_RECOMMENDED":
      return "Ne respecte pas les restrictions";
  }
}

export function recommendationColor(recommendation: Recommendation): string {
  switch (recommendation) {
    case "RECOMMENDED":
      return "#2E7D5B";
    case "VERIFY":
      return "#D99B2B";
    case "NOT_RECOMMENDED":
      return "#C94C4C";
  }
}
