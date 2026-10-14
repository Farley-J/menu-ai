type AnalyzeButtonProps = {
  disabled: boolean;
  onClick: () => void;
};

export function AnalyzeButton({ disabled, onClick }: AnalyzeButtonProps) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className={
        disabled
          ? "w-full rounded-xl border border-[var(--border,#E5E0D8)] bg-[color-mix(in_srgb,var(--secondary,#A8BFA3)_35%,var(--surface,#FFFFFF))] px-5 py-3.5 text-base font-semibold text-[var(--text-secondary,#6B6B66)] shadow-sm"
          : "w-full rounded-xl bg-[var(--primary,#2F5D50)] px-5 py-3.5 text-base font-semibold text-white shadow-sm transition hover:bg-[var(--primary-hover,#24483E)] active:scale-[0.99]"
      }
    >
      Analyser le menu
    </button>
  );
}
