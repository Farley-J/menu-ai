import type { MenuAnalysisResponse } from "@/lib/types";

const STORAGE_KEY = "menu-ai-analysis";

export function saveAnalysis(analysis: MenuAnalysisResponse): void {
  sessionStorage.setItem(STORAGE_KEY, JSON.stringify(analysis));
}

export function loadAnalysis(): MenuAnalysisResponse | null {
  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (!raw) {
    return null;
  }

  try {
    return JSON.parse(raw) as MenuAnalysisResponse;
  } catch {
    return null;
  }
}

export function clearAnalysis(): void {
  sessionStorage.removeItem(STORAGE_KEY);
}
