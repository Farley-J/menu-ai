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
      return "Compatible";
    case "FAIL":
      return "Non compatible";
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
      return "Recommandé";
    case "VERIFY":
      return "À vérifier";
    case "NOT_RECOMMENDED":
      return "Non recommandé";
  }
}

export function scoreTone(score: number): "success" | "warning" | "danger" {
  if (score >= 70) return "success";
  if (score >= 45) return "warning";
  return "danger";
}
