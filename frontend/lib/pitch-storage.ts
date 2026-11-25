const ACTIVE_PROFILE_KEY = "menu-ai-active-profile";
const PITCH_NAV_OPEN_KEY = "menu-ai-pitch-nav-open";

export function loadActiveProfileId(): string | null {
  if (typeof window === "undefined") {
    return null;
  }
  return localStorage.getItem(ACTIVE_PROFILE_KEY);
}

export function saveActiveProfileId(id: string): void {
  localStorage.setItem(ACTIVE_PROFILE_KEY, id);
}

export function clearActiveProfileId(): void {
  localStorage.removeItem(ACTIVE_PROFILE_KEY);
}

export function loadPitchNavOpen(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  return localStorage.getItem(PITCH_NAV_OPEN_KEY) === "1";
}

export function savePitchNavOpen(open: boolean): void {
  localStorage.setItem(PITCH_NAV_OPEN_KEY, open ? "1" : "0");
}
