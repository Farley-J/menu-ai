"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import {
  clearAnalysisError,
  loadAnalysisError,
} from "@/lib/analysis-storage";

export default function AnalysisErrorPage() {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    // Read without deleting — React Strict Mode remounts and would
    // otherwise clear the error on the first pass, then redirect home.
    const stored = loadAnalysisError();
    if (!stored) {
      router.replace("/");
      return;
    }
    setMessage(stored);
    setReady(true);
  }, [router]);

  function handleBackHome() {
    clearAnalysisError();
  }

  if (!ready || !message) {
    return (
      <main className="mx-auto flex w-full max-w-lg flex-1 items-center justify-center px-6 py-16">
        <p className="text-sm text-[var(--text-secondary,#6B6B66)]">Chargement…</p>
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-lg flex-1 flex-col items-center justify-center gap-8 px-6 py-16 text-center">
      <div
        aria-hidden="true"
        className="flex size-16 items-center justify-center rounded-full bg-[color-mix(in_srgb,var(--danger,#C94C4C)_12%,var(--surface,#FFFFFF))] text-3xl text-[var(--danger,#C94C4C)]"
      >
        ✕
      </div>

      <div className="space-y-3">
        <p className="text-sm font-semibold tracking-[0.18em] text-[var(--danger,#C94C4C)] uppercase">
          Échec de l’analyse
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary,#252525)]">
          Impossible d’analyser ce menu
        </h1>
        <p className="text-base leading-7 text-[var(--text-secondary,#6B6B66)]">
          {message}
        </p>
      </div>

      <div className="flex w-full flex-col gap-3 sm:flex-row sm:justify-center">
        <Link
          href="/"
          onClick={handleBackHome}
          className="rounded-xl bg-[var(--primary,#2F5D50)] px-5 py-3.5 text-center text-base font-semibold text-white shadow-sm transition hover:bg-[var(--primary-hover,#24483E)]"
        >
          Réessayer avec un autre menu
        </Link>
      </div>
    </main>
  );
}
