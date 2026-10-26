import type { Meal, RestrictionStatus } from "@/lib/types";
import {
  recommendationLabel,
  restrictionLabel,
  scoreTone,
  statusIcon,
  statusLabel,
} from "@/lib/labels";

type MealCardProps = {
  meal: Meal;
};

function statusColor(status: RestrictionStatus): string {
  switch (status) {
    case "PASS":
      return "var(--success, #2E7D5B)";
    case "FAIL":
      return "var(--danger, #C94C4C)";
    case "UNKNOWN":
      return "var(--warning, #D99B2B)";
  }
}

function scoreColor(score: number): string {
  const tone = scoreTone(score);
  if (tone === "success") return "var(--success, #2E7D5B)";
  if (tone === "warning") return "var(--warning, #D99B2B)";
  return "var(--danger, #C94C4C)";
}

export function MealCard({ meal }: MealCardProps) {
  return (
    <article className="rounded-xl border border-[var(--border,#E5E0D8)] bg-[var(--surface,#FFFFFF)] p-5 shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <h3 className="text-lg font-semibold text-[var(--text-primary,#252525)]">
            {meal.name}
          </h3>
          {meal.description && (
            <p className="text-sm leading-6 text-[var(--text-secondary,#6B6B66)]">
              {meal.description}
            </p>
          )}
        </div>

        <div className="flex shrink-0 flex-col items-end gap-2">
          <span
            className="rounded-full px-2.5 py-1 text-xs font-semibold text-white"
            style={{ backgroundColor: scoreColor(meal.score) }}
          >
            Score {meal.score}
          </span>
          <span className="text-xs font-medium text-[var(--text-secondary,#6B6B66)]">
            {recommendationLabel(meal.recommendation)}
          </span>
        </div>
      </div>

      <div className="mt-4">
        <p className="mb-2 text-xs font-semibold tracking-wide text-[var(--text-secondary,#6B6B66)] uppercase">
          Ingrédients
        </p>
        <ul className="flex flex-wrap gap-2">
          {meal.ingredients.map((ingredient) => (
            <li
              key={ingredient}
              className="rounded-full border border-[var(--border,#E5E0D8)] bg-[color-mix(in_srgb,var(--secondary,#A8BFA3)_18%,var(--surface,#FFFFFF))] px-2.5 py-1 text-xs text-[var(--text-primary,#252525)]"
            >
              {ingredient}
            </li>
          ))}
        </ul>
      </div>

      <div className="mt-4 space-y-2">
        <p className="text-xs font-semibold tracking-wide text-[var(--text-secondary,#6B6B66)] uppercase">
          Vérifications
        </p>
        <ul className="space-y-2">
          {meal.restriction_checks.map((check) => (
            <li
              key={`${meal.name}-${check.restriction}`}
              className="rounded-lg border border-[var(--border,#E5E0D8)] px-3 py-2"
            >
              <p
                className="text-sm font-medium"
                style={{ color: statusColor(check.status) }}
              >
                <span aria-hidden="true">{statusIcon(check.status)} </span>
                {statusLabel(check.status)} — {restrictionLabel(check.restriction)}
              </p>
              <p className="mt-1 text-sm text-[var(--text-secondary,#6B6B66)]">
                {check.reason}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </article>
  );
}
