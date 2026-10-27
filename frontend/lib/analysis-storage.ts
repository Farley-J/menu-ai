import type { MenuAnalysisResponse } from "@/lib/types";

const ANALYSIS_KEY = "menu-ai-analysis";
const PENDING_FILE_KEY = "menu-ai-pending-file";
const ERROR_KEY = "menu-ai-analysis-error";

export function saveAnalysis(analysis: MenuAnalysisResponse): void {
  sessionStorage.setItem(ANALYSIS_KEY, JSON.stringify(analysis));
}

export function loadAnalysis(): MenuAnalysisResponse | null {
  const raw = sessionStorage.getItem(ANALYSIS_KEY);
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
  sessionStorage.removeItem(ANALYSIS_KEY);
}

export function savePendingFileName(fileName: string): void {
  sessionStorage.setItem(PENDING_FILE_KEY, fileName);
}

export function loadPendingFileName(): string | null {
  return sessionStorage.getItem(PENDING_FILE_KEY);
}

export function clearPendingFileName(): void {
  sessionStorage.removeItem(PENDING_FILE_KEY);
}

export function saveAnalysisError(message: string): void {
  sessionStorage.setItem(ERROR_KEY, message);
}

export function loadAnalysisError(): string | null {
  return sessionStorage.getItem(ERROR_KEY);
}

export function clearAnalysisError(): void {
  sessionStorage.removeItem(ERROR_KEY);
}
