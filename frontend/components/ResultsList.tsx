"use client";

import { useState } from "react";
import { MealCard } from "@/components/MealCard";
import type { MenuAnalysisResponse } from "@/lib/types";

type ResultsListProps = {
  analysis: MenuAnalysisResponse;
};

export function ResultsList({ analysis }: ResultsListProps) {
  const [index, setIndex] = useState(0);
  const total = analysis.meals.length;
  const meal = analysis.meals[index];

  if (total === 0 || !meal) {
    return (
      <p className="text-sm text-[var(--text-secondary,#6B6B66)]">
        Aucun plat à afficher.
      </p>
    );
  }

  const canGoPrev = index > 0;
  const canGoNext = index < total - 1;

  return (
    <section className="space-y-4">
      <div className="space-y-1">
        <h2 className="text-sm font-semibold tracking-wide text-[var(--text-secondary,#6B6B66)] uppercase">
          Résultats
        </h2>
        {analysis.restaurant_name && (
          <p className="text-base font-medium text-[var(--text-primary,#252525)]">
            {analysis.restaurant_name}
          </p>
        )}
        <p className="text-sm text-[var(--text-secondary,#6B6B66)]">
          Plat {index + 1} sur {total} — données de démonstration
        </p>
      </div>

      <div className="flex items-stretch gap-2 sm:gap-3">
        <button
          type="button"
          aria-label="Plat précédent"
          disabled={!canGoPrev}
          onClick={() => setIndex((current) => Math.max(0, current - 1))}
          className="flex shrink-0 items-center justify-center self-center rounded-full border border-[var(--border,#E5E0D8)] bg-[var(--surface,#FFFFFF)] size-11 text-xl text-[var(--text-primary,#252525)] shadow-sm transition enabled:hover:border-[var(--text-secondary,#6B6B66)] enabled:hover:bg-[color-mix(in_srgb,var(--text-primary,#252525)_6%,var(--surface,#FFFFFF))] disabled:cursor-not-allowed disabled:opacity-35"
        >
          ‹
        </button>

        <div className="min-w-0 flex-1">
          <MealCard meal={meal} />
        </div>

        <button
          type="button"
          aria-label="Plat suivant"
          disabled={!canGoNext}
          onClick={() => setIndex((current) => Math.min(total - 1, current + 1))}
          className="flex shrink-0 items-center justify-center self-center rounded-full border border-[var(--border,#E5E0D8)] bg-[var(--surface,#FFFFFF)] size-11 text-xl text-[var(--text-primary,#252525)] shadow-sm transition enabled:hover:border-[var(--text-secondary,#6B6B66)] enabled:hover:bg-[color-mix(in_srgb,var(--text-primary,#252525)_6%,var(--surface,#FFFFFF))] disabled:cursor-not-allowed disabled:opacity-35"
        >
          ›
        </button>
      </div>

      <div className="flex justify-center gap-2" aria-hidden="true">
        {analysis.meals.map((item, dotIndex) => (
          <button
            key={item.name}
            type="button"
            aria-label={`Aller au plat ${dotIndex + 1}`}
            onClick={() => setIndex(dotIndex)}
            className={`size-2 rounded-full transition ${
              dotIndex === index
                ? "bg-[var(--primary,#2F5D50)]"
                : "bg-[var(--border,#E5E0D8)]"
            }`}
          />
        ))}
      </div>
    </section>
  );
}
