"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  clearPendingFileName,
  loadPendingFileName,
  saveAnalysis,
  saveAnalysisError,
} from "@/lib/analysis-storage";
import { getMockOutcome, wait } from "@/lib/mock-analysis";

const LOADING_MESSAGES = [
  "Lecture du menu PDF…",
  "Identification des plats…",
  "Extraction des ingrédients…",
  "Vérification des restrictions…",
  "Calcul des scores de compatibilité…",
  "Préparation des recommandations…",
];

const MESSAGE_INTERVAL_MS = 2000;
const TOTAL_WAIT_MS = 6000;

export default function AnalyzingPage() {
  const router = useRouter();
  const [messageIndex, setMessageIndex] = useState(0);

  useEffect(() => {
    const fileName = loadPendingFileName();
    if (!fileName) {
      router.replace("/");
      return;
    }

    const messageTimer = window.setInterval(() => {
      setMessageIndex((current) => (current + 1) % LOADING_MESSAGES.length);
    }, MESSAGE_INTERVAL_MS);

    let cancelled = false;

    async function finishAnalysis() {
      await wait(TOTAL_WAIT_MS);
      if (cancelled) {
        return;
      }

      const pendingName = loadPendingFileName();
      clearPendingFileName();

      if (!pendingName) {
        router.replace("/");
        return;
      }

      const outcome = getMockOutcome(pendingName);

      if (outcome.kind === "error") {
        saveAnalysisError(
          outcome.errorMessage ??
            "Une erreur inattendue est survenue pendant l’analyse.",
        );
        router.replace("/error-analysis");
        return;
      }

      if (outcome.analysis) {
        saveAnalysis(outcome.analysis);
        router.replace("/results");
      }
    }

    void finishAnalysis();

    return () => {
      cancelled = true;
      window.clearInterval(messageTimer);
    };
  }, [router]);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col items-center justify-center gap-8 px-6 py-16 text-center">
      <div
        className="size-14 animate-spin rounded-full border-4 border-[var(--border,#E5E0D8)] border-t-[var(--primary,#2F5D50)]"
        aria-hidden="true"
      />

      <div className="space-y-3">
        <p className="text-sm font-semibold tracking-[0.2em] text-[var(--accent,#D97757)] uppercase">
          Menu AI
        </p>
        <h1 className="text-2xl font-semibold tracking-tight text-[var(--text-primary,#252525)] sm:text-3xl">
          Analyse en cours
        </h1>
        <p
          key={messageIndex}
          className="min-h-6 text-base text-[var(--text-secondary,#6B6B66)] transition-opacity duration-300"
          aria-live="polite"
        >
          {LOADING_MESSAGES[messageIndex]}
        </p>
      </div>

      <div className="flex gap-1.5" aria-hidden="true">
        {[0, 1, 2].map((dot) => (
          <span
            key={dot}
            className="size-2 animate-pulse rounded-full bg-[var(--secondary,#A8BFA3)]"
            style={{ animationDelay: `${dot * 200}ms` }}
          />
        ))}
      </div>
    </main>
  );
}
