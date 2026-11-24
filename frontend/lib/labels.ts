import type { Recommendation, RestrictionStatus } from "@/lib/types";
import { RESTRICTIONS } from "@/lib/restrictions";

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

export function statusIcon(status: RestrictionStatus): string {
  switch (status) {
    case "PASS":
      return "✓";
    case "FAIL":
      return "✕";
    case "UNKNOWN":
      return "⚠";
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

export function recommendationTone(
  recommendation: Recommendation,
): "success" | "warning" | "danger" {
  switch (recommendation) {
    case "RECOMMENDED":
      return "success";
    case "VERIFY":
      return "warning";
    case "NOT_RECOMMENDED":
      return "danger";
  }
}

export function recommendationColor(recommendation: Recommendation): string {
  const tone = recommendationTone(recommendation);
  if (tone === "success") return "var(--success, #2E7D5B)";
  if (tone === "warning") return "var(--warning, #D99B2B)";
  return "var(--danger, #C94C4C)";
}
