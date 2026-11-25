type ServerAlertBannerProps = {
  message: string;
  menuLanguage?: string | null;
};

export function ServerAlertBanner({
  message,
  menuLanguage,
}: ServerAlertBannerProps) {
  return (
    <section
      aria-label="Message pour le serveur"
      className="rounded-xl border-2 border-[var(--primary,#2F5D50)] bg-[var(--surface,#FFFFFF)] px-5 py-5 shadow-sm"
    >
      <p className="text-xs font-semibold tracking-wide text-[var(--primary,#2F5D50)] uppercase">
        À montrer au serveur
        {menuLanguage ? ` · ${menuLanguage.toUpperCase()}` : ""}
      </p>
      <p className="mt-3 text-lg leading-8 font-medium whitespace-pre-wrap text-[var(--text-primary,#252525)] sm:text-xl">
        {message}
      </p>
    </section>
  );
}
