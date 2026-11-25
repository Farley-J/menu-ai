import { HomeIconLink } from "@/components/HomeIconLink";
import { PITCH_SAVED_MEALS } from "@/lib/pitch-data";
import { restrictionLabel } from "@/lib/labels";

export default function SavedPage() {
  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-6 pt-20 pb-10 sm:pb-14">
      <header className="space-y-3">
        <HomeIconLink />
        <p className="text-sm font-semibold tracking-[0.12em] text-[var(--accent,#D97757)] uppercase">
          Menu Restriction Analyzer
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary,#252525)]">
          Plats sauvegardés
        </h1>
        <p className="text-base leading-7 text-[var(--text-secondary,#6B6B66)]">
          Plats déjà validés (données simulées pour le pitch).
        </p>
      </header>

      <ul className="space-y-3">
        {PITCH_SAVED_MEALS.map((meal) => (
          <li
            key={meal.id}
            className="rounded-xl border border-[var(--border,#E5E0D8)] bg-[var(--surface,#FFFFFF)] px-4 py-4 shadow-sm"
          >
            <h2 className="text-base font-semibold text-[var(--text-primary,#252525)]">
              {meal.name}
            </h2>
            <p className="mt-1 text-sm text-[var(--text-secondary,#6B6B66)]">
              {meal.restaurantName} · sauvé le {meal.savedAt}
            </p>
            <ul className="mt-3 flex flex-wrap gap-2">
              {meal.restrictions.map((id) => (
                <li
                  key={id}
                  className="rounded-full border border-[var(--border,#E5E0D8)] bg-[color-mix(in_srgb,var(--secondary,#A8BFA3)_18%,var(--surface,#FFFFFF))] px-2.5 py-1 text-xs text-[var(--text-primary,#252525)]"
                >
                  {restrictionLabel(id)}
                </li>
              ))}
            </ul>
          </li>
        ))}
      </ul>
    </main>
  );
}
