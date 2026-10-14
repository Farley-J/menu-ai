import { RESTRICTIONS, type RestrictionId } from "@/lib/restrictions";

type RestrictionSelectorProps = {
  selected: RestrictionId[];
  onChange: (selected: RestrictionId[]) => void;
};

export function RestrictionSelector({
  selected,
  onChange,
}: RestrictionSelectorProps) {
  function toggle(id: RestrictionId) {
    if (selected.includes(id)) {
      onChange(selected.filter((item) => item !== id));
      return;
    }
    onChange([...selected, id]);
  }

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold tracking-wide text-[var(--text-secondary,#6B6B66)] uppercase">
        Restrictions alimentaires
      </h2>
      <ul className="grid gap-2 sm:grid-cols-2">
        {RESTRICTIONS.map((restriction) => {
          const checked = selected.includes(restriction.id);
          return (
            <li key={restriction.id}>
              <label
                className={`flex cursor-pointer items-center gap-3 rounded-lg border px-3 py-3 text-sm text-[var(--text-primary,#252525)] transition ${
                  checked
                    ? "border-[var(--primary,#2F5D50)] bg-[color-mix(in_srgb,var(--secondary,#A8BFA3)_30%,var(--surface,#FFFFFF))]"
                    : "border-[var(--border,#E5E0D8)] bg-[var(--surface,#FFFFFF)] hover:border-[var(--primary,#2F5D50)]"
                }`}
              >
                <input
                  type="checkbox"
                  checked={checked}
                  onChange={() => toggle(restriction.id)}
                  className="size-4 accent-[var(--primary,#2F5D50)]"
                />
                <span>{restriction.label}</span>
              </label>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
