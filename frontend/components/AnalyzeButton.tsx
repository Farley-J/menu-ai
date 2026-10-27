type AnalyzeButtonProps = {
  disabled: boolean;
  loading?: boolean;
  onClick: () => void;
};

export function AnalyzeButton({
  disabled,
  loading = false,
  onClick,
}: AnalyzeButtonProps) {
  const isDisabled = disabled || loading;

  return (
    <button
      type="button"
      disabled={isDisabled}
      onClick={onClick}
      className={
        loading
          ? "w-full rounded-xl bg-[var(--primary,#2F5D50)] px-5 py-3.5 text-base font-semibold text-white shadow-sm opacity-90"
          : isDisabled
            ? "w-full rounded-xl border border-[var(--border,#E5E0D8)] bg-[color-mix(in_srgb,var(--secondary,#A8BFA3)_35%,var(--surface,#FFFFFF))] px-5 py-3.5 text-base font-semibold text-[var(--text-secondary,#6B6B66)] shadow-sm"
            : "w-full rounded-xl bg-[var(--primary,#2F5D50)] px-5 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-[var(--primary-hover,#24483E)] active:scale-[0.99]"
      }
    >
      {loading ? "Analyse en cours…" : "Analyser le menu"}
    </button>
  );
}
