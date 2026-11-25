import type { Meal, RestrictionStatus } from "@/lib/types";
import {
  recommendationColor,
  recommendationLabel,
  restrictionLabel,
  statusIcon,
  statusLabel,
} from "@/lib/labels";

type MealCardProps = {
  meal: Meal;
  expanded: boolean;
  onToggle: () => void;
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

export function MealCard({ meal, expanded, onToggle }: MealCardProps) {
  const color = recommendationColor(meal.recommendation);

  return (
    <article className="overflow-hidden rounded-xl border border-[var(--border,#E5E0D8)] bg-[var(--surface,#FFFFFF)] shadow-sm">
      <div className="flex items-stretch gap-3 p-4">
        <span
          aria-hidden="true"
          className="w-1.5 shrink-0 self-stretch rounded-full"
          style={{ backgroundColor: color }}
        />

        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="text-base font-semibold text-[var(--text-primary,#252525)]">
            {meal.name}
          </h3>
          {meal.original_name &&
            meal.original_name.trim().toLowerCase() !==
              meal.name.trim().toLowerCase() && (
              <p className="text-sm text-[var(--text-secondary,#6B6B66)]">
                {meal.original_name}
              </p>
            )}
          <p className="text-sm font-medium" style={{ color }}>
            {recommendationLabel(meal.recommendation)}
          </p>
        </div>

        <button
          type="button"
          aria-expanded={expanded}
          aria-label={expanded ? "Masquer les détails" : "Afficher les détails"}
          onClick={onToggle}
          className="flex size-10 shrink-0 items-center justify-center self-center rounded-full border border-[var(--border,#E5E0D8)] text-[var(--text-primary,#252525)] transition hover:bg-[color-mix(in_srgb,var(--text-primary,#252525)_6%,var(--surface,#FFFFFF))]"
        >
          <span
            aria-hidden="true"
            className={`inline-block text-lg leading-none transition-transform ${
              expanded ? "rotate-90" : ""
            }`}
          >
            ›
          </span>
        </button>
      </div>

      {expanded && (
        <div className="space-y-4 border-t border-[var(--border,#E5E0D8)] px-4 py-4">
          {meal.description && (
            <p className="text-sm leading-6 text-[var(--text-secondary,#6B6B66)]">
              {meal.description}
            </p>
          )}

          <div>
            <p className="mb-2 text-xs font-semibold tracking-wide text-[var(--text-secondary,#6B6B66)] uppercase">
              Ingrédients
            </p>
            {meal.ingredients.length > 0 ? (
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
            ) : (
              <p className="text-sm text-[var(--text-secondary,#6B6B66)]">
                Aucun ingrédient listé.
              </p>
            )}
          </div>

          <div className="space-y-2">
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
                    {statusLabel(check.status)} —{" "}
                    {restrictionLabel(check.restriction)}
                  </p>
                  <p className="mt-1 text-sm text-[var(--text-secondary,#6B6B66)]">
                    {check.reason}
                  </p>
                </li>
              ))}
            </ul>
          </div>
        </div>
      )}
    </article>
  );
}
