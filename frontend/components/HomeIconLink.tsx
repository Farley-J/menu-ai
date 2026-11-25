import Link from "next/link";

export function HomeIconLink() {
  return (
    <Link
      href="/"
      aria-label="Accueil"
      className="inline-flex size-10 items-center justify-center rounded-full border border-[var(--border,#E5E0D8)] text-[var(--primary,#2F5D50)] transition hover:border-[var(--primary,#2F5D50)] hover:bg-[color-mix(in_srgb,var(--secondary,#A8BFA3)_25%,var(--surface,#FFFFFF))]"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-5"
        aria-hidden="true"
      >
        <path d="M4 10.5 12 4l8 6.5" />
        <path d="M6.5 9.5V20h11V9.5" />
      </svg>
    </Link>
  );
}
