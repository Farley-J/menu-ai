import { HomeIconLink } from "@/components/HomeIconLink";
import { PricingPanel } from "@/components/PricingPanel";

export default function PricingPage() {
  return (
    <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-8 px-6 pt-20 pb-10 sm:pb-14">
      <header className="space-y-3">
        <HomeIconLink />
        <p className="text-sm font-semibold tracking-[0.12em] text-[var(--accent,#D97757)] uppercase">
          Menu Restriction Analyzer
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary,#252525)] sm:text-4xl">
          Nos offres
        </h1>
      </header>

      <PricingPanel />
    </main>
  );
}
