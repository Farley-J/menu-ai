type ErrorMessageProps = {
  title?: string;
  message: string;
  onRetry?: () => void;
};

export function ErrorMessage({
  title = "Une erreur est survenue",
  message,
  onRetry,
}: ErrorMessageProps) {
  return (
    <div
      role="alert"
      className="rounded-xl border border-[color-mix(in_srgb,var(--danger,#C94C4C)_35%,var(--border,#E5E0D8))] bg-[color-mix(in_srgb,var(--danger,#C94C4C)_8%,var(--surface,#FFFFFF))] px-4 py-4"
    >
      <p className="text-sm font-semibold text-[var(--danger,#C94C4C)]">
        ✕ {title}
      </p>
      <p className="mt-1 text-sm text-[var(--text-primary,#252525)]">{message}</p>
      {onRetry && (
        <button
          type="button"
          onClick={onRetry}
          className="mt-3 rounded-lg border border-[var(--border,#E5E0D8)] bg-[var(--surface,#FFFFFF)] px-3 py-2 text-sm font-medium text-[var(--text-primary,#252525)] transition hover:border-[var(--text-secondary,#6B6B66)]"
        >
          Réessayer
        </button>
      )}
    </div>
  );
}
