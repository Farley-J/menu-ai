import type { MenuAnalysisResponse } from "@/lib/types";

const API_BASE =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, "") ||
  "http://127.0.0.1:8001";

function extractErrorMessage(payload: unknown, fallback: string): string {
  if (!payload || typeof payload !== "object") {
    return fallback;
  }

  const detail = (payload as { detail?: unknown }).detail;
  if (typeof detail === "string") {
    return detail;
  }
  if (detail && typeof detail === "object") {
    const message = (detail as { message?: unknown }).message;
    if (typeof message === "string" && message.trim()) {
      return message;
    }
  }
  return fallback;
}

export async function analyzeMenu(
  file: File,
  restrictions: string[],
): Promise<MenuAnalysisResponse> {
  const form = new FormData();
  form.append("file", file);
  form.append("restrictions", JSON.stringify(restrictions));

  let response: Response;
  try {
    response = await fetch(`${API_BASE}/api/analyze-menu`, {
      method: "POST",
      body: form,
    });
  } catch {
    throw new Error(
      "Impossible de joindre le serveur. Vérifie que le backend est démarré, puis réessaie.",
    );
  }

  if (!response.ok) {
    let payload: unknown = null;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }
    throw new Error(
      extractErrorMessage(
        payload,
        `Erreur d’analyse (${response.status}). Réessaie plus tard.`,
      ),
    );
  }

  return (await response.json()) as MenuAnalysisResponse;
}

export function getApiBaseUrl(): string {
  return API_BASE;
}
