import { PITCH_PROFILES } from "@/lib/pitch-data";

type ProfileSwitcherProps = {
  activeProfileId: string | null;
  onSelect: (profileId: string) => void;
  onClear: () => void;
};

export function ProfileSwitcher({
  activeProfileId,
  onSelect,
  onClear,
}: ProfileSwitcherProps) {
  return (
    <section className="space-y-3">
      <div className="space-y-1">
        <h2 className="text-sm font-semibold tracking-wide text-[var(--text-secondary,#6B6B66)] uppercase">
          Profil actif
        </h2>
        <p className="text-sm text-[var(--text-secondary,#6B6B66)]">
          (simulation pitch)
        </p>
      </div>

      <ul className="grid gap-2 sm:grid-cols-3">
        {PITCH_PROFILES.map((profile) => {
          const selected = activeProfileId === profile.id;
          return (
            <li key={profile.id}>
              <button
                type="button"
                onClick={() =>
                  selected ? onClear() : onSelect(profile.id)
                }
                aria-pressed={selected}
                className={`flex w-full flex-col items-start gap-0.5 rounded-lg border px-3 py-3 text-left transition ${
                  selected
                    ? "border-[var(--primary,#2F5D50)] bg-[color-mix(in_srgb,var(--secondary,#A8BFA3)_30%,var(--surface,#FFFFFF))]"
                    : "border-[var(--border,#E5E0D8)] bg-[var(--surface,#FFFFFF)] hover:border-[var(--primary,#2F5D50)]"
                }`}
              >
                <span className="text-sm font-semibold text-[var(--text-primary,#252525)]">
                  {profile.name}
                </span>
                <span className="text-xs text-[var(--text-secondary,#6B6B66)]">
                  {profile.subtitle}
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
