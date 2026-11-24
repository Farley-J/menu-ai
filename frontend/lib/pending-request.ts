import type { RestrictionId } from "@/lib/restrictions";
import type { MenuAnalysisResponse } from "@/lib/types";

export type PendingAnalysisRequest = {
  file: File;
  restrictions: RestrictionId[];
  /** In-flight API call started from the home page */
  resultPromise: Promise<MenuAnalysisResponse>;
};

let pending: PendingAnalysisRequest | null = null;

export function setPendingAnalysisRequest(
  request: PendingAnalysisRequest,
): void {
  pending = request;
}

export function peekPendingAnalysisRequest(): PendingAnalysisRequest | null {
  return pending;
}

export function clearPendingAnalysisRequest(): void {
  pending = null;
}
