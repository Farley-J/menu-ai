type StatusPanelProps = {
  title: string;
  message: string;
  tone?: "neutral" | "info" | "warning";
};

export function StatusPanel({
  title,
  message,
  tone = "neutral",
}: StatusPanelProps) {
  const accent =
    tone === "info"
      ? "var(--info, #4F7CAC)"
      : tone === "warning"
        ? "var(--warning, #D99B2B)"
        : "var(--text-secondary, #6B6B66)";

  return (
    <div className="rounded-xl border border-[var(--border,#E5E0D8)] bg-[var(--surface,#FFFFFF)] px-5 py-8 text-center shadow-sm">
      <p className="text-sm font-semibold" style={{ color: accent }}>
        {title}
      </p>
      <p className="mt-2 text-sm leading-6 text-[var(--text-secondary,#6B6B66)]">
        {message}
      </p>
    </div>
  );
}
