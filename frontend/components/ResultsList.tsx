"use client";

import { useEffect, useState } from "react";
import { MealCard } from "@/components/MealCard";
import { StatusPanel } from "@/components/StatusPanel";
import type { MenuAnalysisResponse } from "@/lib/types";

const PAGE_SIZE = 10;

type ResultsListProps = {
  analysis: MenuAnalysisResponse;
};

export function ResultsList({ analysis }: ResultsListProps) {
  const [page, setPage] = useState(0);
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const total = analysis.meals.length;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));

  useEffect(() => {
    setPage(0);
    setOpenIndex(null);
  }, [analysis]);

  if (total === 0) {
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
        </div>
        <StatusPanel
          tone="warning"
          title="Aucun plat trouvé"
          message="L’analyse n’a retourné aucun plat identifiable sur ce menu. Essaie un autre fichier ou d’autres restrictions."
        />
      </section>
    );
  }

  const safePage = Math.min(page, pageCount - 1);
  const start = safePage * PAGE_SIZE;
  const pageMeals = analysis.meals.slice(start, start + PAGE_SIZE);
  const canGoPrev = safePage > 0;
  const canGoNext = safePage < pageCount - 1;
  const rangeStart = start + 1;
  const rangeEnd = start + pageMeals.length;

  function goToPage(next: number) {
    setPage(next);
    setOpenIndex(null);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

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
          {total} plat{total > 1 ? "s" : ""}
        </p>
        <p className="text-sm text-[var(--text-secondary,#6B6B66)]">
          Affichage {rangeStart}–{rangeEnd}
          {pageCount > 1 ? ` · page ${safePage + 1} sur ${pageCount}` : null}
        </p>
      </div>

      <ul className="space-y-3">
        {pageMeals.map((meal, index) => {
          const absoluteIndex = start + index;
          return (
            <li key={`${meal.name}-${absoluteIndex}`}>
              <MealCard
                meal={meal}
                expanded={openIndex === absoluteIndex}
                onToggle={() =>
                  setOpenIndex((current) =>
                    current === absoluteIndex ? null : absoluteIndex,
                  )
                }
              />
            </li>
          );
        })}
      </ul>

      {pageCount > 1 && (
        <nav
          aria-label="Pagination des résultats"
          className="flex flex-wrap items-center justify-between gap-3 pt-2"
        >
          <button
            type="button"
            disabled={!canGoPrev}
            onClick={() => goToPage(safePage - 1)}
            className="rounded-lg border border-[var(--border,#E5E0D8)] bg-[var(--surface,#FFFFFF)] px-4 py-2 text-sm font-medium text-[var(--text-primary,#252525)] transition enabled:hover:border-[var(--text-secondary,#6B6B66)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            ← Précédent
          </button>
          <p className="text-sm text-[var(--text-secondary,#6B6B66)]">
            Page {safePage + 1} / {pageCount}
          </p>
          <button
            type="button"
            disabled={!canGoNext}
            onClick={() => goToPage(safePage + 1)}
            className="rounded-lg border border-[var(--border,#E5E0D8)] bg-[var(--surface,#FFFFFF)] px-4 py-2 text-sm font-medium text-[var(--text-primary,#252525)] transition enabled:hover:border-[var(--text-secondary,#6B6B66)] disabled:cursor-not-allowed disabled:opacity-40"
          >
            Suivant →
          </button>
        </nav>
      )}
    </section>
  );
}
