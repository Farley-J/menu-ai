import { fetch as expoFetch } from "expo/fetch";
import { File, Paths } from "expo-file-system";
import type { MenuAnalysisResponse } from "./types";

const API_BASE =
  (process.env.EXPO_PUBLIC_API_URL ?? "http://127.0.0.1:8001").replace(
    /\/$/,
    "",
  );

export type MenuImage = {
  uri: string;
  name: string;
  mimeType: string;
};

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

async function parseError(response: Response): Promise<string> {
  let payload: unknown = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }
  return extractErrorMessage(
    payload,
    `Erreur d’analyse (${response.status}). Réessaie plus tard.`,
  );
}

function resolveUploadName(image: MenuImage, source: File): string {
  if (image.name && /\.(jpe?g|png|webp)$/i.test(image.name)) {
    return image.name;
  }
  if (/\.(jpe?g|png|webp)$/i.test(source.name)) {
    return source.name;
  }
  if (image.mimeType.includes("png")) {
    return "menu.png";
  }
  if (image.mimeType.includes("webp")) {
    return "menu.webp";
  }
  return "menu.jpg";
}

/** Copie locale avec un nom/extension propres pour FastAPI. */
function prepareUploadFile(image: MenuImage): File {
  const source = new File(image.uri);
  if (!source.exists) {
    throw new Error("La photo est introuvable sur l’appareil. Reprends-en une.");
  }

  const uploadName = resolveUploadName(image, source);
  const destination = new File(Paths.cache, uploadName);
  if (destination.exists) {
    destination.delete();
  }
  source.copySync(destination);
  return destination;
}

/** Vérifie que le backend est joignable depuis le téléphone. */
export async function checkBackendHealth(): Promise<{
  ok: boolean;
  detail: string;
}> {
  try {
    const response = await expoFetch(`${API_BASE}/health`, {
      method: "GET",
    });
    if (!response.ok) {
      return {
        ok: false,
        detail: `HTTP ${response.status} — ${API_BASE}`,
      };
    }
    const body = (await response.json()) as {
      status?: string;
      openai_configured?: boolean;
    };
    if (body.status !== "ok") {
      return { ok: false, detail: `Réponse inattendue — ${API_BASE}` };
    }
    if (body.openai_configured === false) {
      return {
        ok: false,
        detail: `Backend OK mais clé OpenAI manquante — ${API_BASE}`,
      };
    }
    return { ok: true, detail: API_BASE };
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    return {
      ok: false,
      detail: `Injoignable (${API_BASE}) — ${reason}`,
    };
  }
}

export async function analyzeMenu(
  image: MenuImage,
  restrictions: string[],
): Promise<MenuAnalysisResponse> {
  // Expo 58 / expo/fetch n’accepte pas le FormData RN { uri, name, type }.
  // Il faut un File (Blob) d’expo-file-system.
  const file = prepareUploadFile(image);

  const form = new FormData();
  form.append("file", file);
  form.append("restrictions", JSON.stringify(restrictions));

  let response: Response;
  try {
    response = await expoFetch(`${API_BASE}/api/analyze-menu`, {
      method: "POST",
      body: form,
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Impossible de joindre le serveur (${API_BASE}). ${reason}`,
    );
  }

  if (!response.ok) {
    throw new Error(await parseError(response));
  }

  return (await response.json()) as MenuAnalysisResponse;
}

export function getApiBaseUrl(): string {
  return API_BASE;
}
