"use client";

import { useState } from "react";
import { AnalyzeButton } from "@/components/AnalyzeButton";
import { MenuUploader } from "@/components/MenuUploader";
import { RestrictionSelector } from "@/components/RestrictionSelector";
import type { RestrictionId } from "@/lib/restrictions";

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [restrictions, setRestrictions] = useState<RestrictionId[]>([]);
  const [message, setMessage] = useState<string | null>(null);

  const canAnalyze = file !== null && restrictions.length > 0;

  function handleAnalyze() {
    if (!canAnalyze) {
      return;
    }

    // Pas d'appel backend pour l'instant (étape B2).
    setMessage(
      `Prêt à analyser « ${file.name} » avec ${restrictions.length} restriction(s). Connexion API à venir.`,
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-6 py-10 sm:py-14">
      <header className="flex flex-col items-center space-y-4 text-center">
        <div className="flex items-center gap-2.5">
          <span
            aria-hidden="true"
            className="flex size-10 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--secondary,#A8BFA3)_35%,var(--surface,#FFFFFF))] text-[var(--primary,#2F5D50)]"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="size-5"
            >
              <path d="M4 3v8a4 4 0 0 0 4 4h0a4 4 0 0 0 4-4V3" />
              <path d="M8 3v18" />
              <path d="M16 3v4a3 3 0 0 0 3 3h0" />
              <path d="M19 3v18" />
            </svg>
          </span>
          <p className="text-sm font-semibold tracking-[0.2em] text-[var(--accent,#D97757)] uppercase">
            Menu AI
          </p>
        </div>
        <h1 className="max-w-2xl text-3xl font-semibold tracking-tight text-[var(--text-primary,#252525)] sm:text-4xl">
          Analyse ton menu selon tes restrictions
        </h1>
        <p className="max-w-xl text-base leading-7 text-[var(--text-secondary,#6B6B66)]">
          Téléverse un menu PDF, choisis tes contraintes alimentaires, puis lance
          l’analyse.
        </p>
      </header>

      <div className="space-y-8">
        <MenuUploader file={file} onFileChange={setFile} />
        <RestrictionSelector
          selected={restrictions}
          onChange={setRestrictions}
        />

        <div className="space-y-2">
          {!canAnalyze && (
            <p className="text-sm text-[var(--text-secondary,#6B6B66)]">
              {!file
                ? "Sélectionne un PDF pour continuer."
                : "Sélectionne au moins une restriction alimentaire."}
            </p>
          )}
          <AnalyzeButton disabled={!canAnalyze} onClick={handleAnalyze} />
        </div>

        {message && (
          <p className="rounded-xl border border-[var(--border,#E5E0D8)] bg-[var(--surface,#FFFFFF)] px-4 py-3 text-sm text-[var(--text-primary,#252525)] shadow-sm">
            {message}
          </p>
        )}
      </div>
    </main>
  );
}
