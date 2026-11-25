"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AnalyzeButton } from "@/components/AnalyzeButton";
import { MenuUploader } from "@/components/MenuUploader";
import { ProfileSwitcher } from "@/components/ProfileSwitcher";
import { RestrictionSelector } from "@/components/RestrictionSelector";
import { analyzeMenu } from "@/lib/api";
import { getPitchProfile } from "@/lib/pitch-data";
import {
  clearActiveProfileId,
  loadActiveProfileId,
  saveActiveProfileId,
} from "@/lib/pitch-storage";
import { setPendingAnalysisRequest } from "@/lib/pending-request";
import type { RestrictionId } from "@/lib/restrictions";

export default function Home() {
  const router = useRouter();
  const [file, setFile] = useState<File | null>(null);
  const [restrictions, setRestrictions] = useState<RestrictionId[]>([]);
  const [activeProfileId, setActiveProfileId] = useState<string | null>(null);

  useEffect(() => {
    const storedId = loadActiveProfileId();
    const profile = getPitchProfile(storedId);
    if (!profile) {
      return;
    }
    setActiveProfileId(profile.id);
    setRestrictions([...profile.restrictionIds]);
  }, []);

  const canAnalyze = file !== null && restrictions.length > 0;

  function handleSelectProfile(profileId: string) {
    const profile = getPitchProfile(profileId);
    if (!profile) {
      return;
    }
    setActiveProfileId(profile.id);
    setRestrictions([...profile.restrictionIds]);
    saveActiveProfileId(profile.id);
  }

  function handleClearProfile() {
    setActiveProfileId(null);
    setRestrictions([]);
    clearActiveProfileId();
  }

  function handleAnalyze() {
    if (!canAnalyze || !file) {
      return;
    }

    // Start the backend call immediately, then show the waiting page.
    const resultPromise = analyzeMenu(file, restrictions);
    setPendingAnalysisRequest({ file, restrictions, resultPromise });
    router.push("/analyzing");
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
          <p className="text-sm font-semibold tracking-[0.12em] text-[var(--accent,#D97757)] uppercase sm:tracking-[0.16em]">
            Menu Restriction Analyzer
          </p>
        </div>
        <h1 className="max-w-2xl text-3xl font-semibold tracking-tight text-[var(--text-primary,#252525)] sm:text-4xl">
          Analyse ton menu selon tes restrictions
        </h1>
        <p className="max-w-xl text-base leading-7 text-[var(--text-secondary,#6B6B66)]">
          Téléverse un menu (PDF ou photo), dans n’importe quelle langue, choisis
          tes contraintes alimentaires, puis lance l’analyse.
        </p>
        <Link
          href="/pricing"
          className="text-sm font-medium text-[var(--primary,#2F5D50)] underline-offset-4 transition hover:underline"
        >
          Voir les offres
        </Link>
      </header>

      <div className="space-y-8">
        <MenuUploader file={file} onFileChange={setFile} />
        <ProfileSwitcher
          activeProfileId={activeProfileId}
          onSelect={handleSelectProfile}
          onClear={handleClearProfile}
        />
        <RestrictionSelector
          selected={restrictions}
          onChange={setRestrictions}
        />

        <div className="space-y-3">
          {!canAnalyze && (
            <p className="text-sm text-[var(--text-secondary,#6B6B66)]">
              {!file
                ? "Sélectionne un menu (PDF ou image) pour continuer."
                : "Sélectionne au moins une restriction alimentaire."}
            </p>
          )}

          <AnalyzeButton disabled={!canAnalyze} onClick={handleAnalyze} />
        </div>
      </div>
    </main>
  );
}
