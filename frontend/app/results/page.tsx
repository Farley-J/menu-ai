"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ResultsList } from "@/components/ResultsList";
import { ServerAlertBanner } from "@/components/ServerAlertBanner";
import { StatusPanel } from "@/components/StatusPanel";
import { loadAnalysis } from "@/lib/analysis-storage";
import type { MenuAnalysisResponse } from "@/lib/types";

export default function ResultsPage() {
  const router = useRouter();
  const [analysis, setAnalysis] = useState<MenuAnalysisResponse | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const stored = loadAnalysis();
    if (!stored) {
      router.replace("/");
      return;
    }
    setAnalysis(stored);
    setReady(true);
  }, [router]);

  if (!ready || !analysis) {
    return (
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-6 py-10">
        <StatusPanel
          tone="info"
          title="Chargement"
          message="Préparation de la page de résultats…"
        />
      </main>
    );
  }

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-6 py-10 sm:py-14">
      <header className="space-y-3">
        <Link
          href="/"
          className="inline-flex text-sm font-medium text-[var(--primary,#2F5D50)] transition hover:text-[var(--primary-hover,#24483E)]"
        >
          ← Nouvelle analyse
        </Link>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary,#252525)]">
          Résultats de l’analyse
        </h1>
      </header>

      {analysis.server_alert ? (
        <ServerAlertBanner
          message={analysis.server_alert}
          menuLanguage={analysis.menu_language}
        />
      ) : null}

      <ResultsList analysis={analysis} />
    </main>
  );
}
