import { HomeIconLink } from "@/components/HomeIconLink";
import { PITCH_RESTAURANTS } from "@/lib/pitch-data";

export default function HistoryPage() {
  const favorites = PITCH_RESTAURANTS.filter((item) => item.favorite);
  const others = PITCH_RESTAURANTS.filter((item) => !item.favorite);

  return (
    <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col gap-8 px-6 pt-20 pb-10 sm:pb-14">
      <header className="space-y-3">
        <HomeIconLink />
        <p className="text-sm font-semibold tracking-[0.12em] text-[var(--accent,#D97757)] uppercase">
          Menu Restriction Analyzer
        </p>
        <h1 className="text-3xl font-semibold tracking-tight text-[var(--text-primary,#252525)]">
          Historique
        </h1>
        <p className="text-base leading-7 text-[var(--text-secondary,#6B6B66)]">
          Restaurants visités et favoris (données simulées pour le pitch).
        </p>
      </header>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold tracking-wide text-[var(--text-secondary,#6B6B66)] uppercase">
          Favoris
        </h2>
        <ul className="space-y-3">
          {favorites.map((restaurant) => (
            <li
              key={restaurant.id}
              className="rounded-xl border border-[var(--primary,#2F5D50)] bg-[var(--surface,#FFFFFF)] px-4 py-4 shadow-sm"
            >
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-base font-semibold text-[var(--text-primary,#252525)]">
                  {restaurant.name}
                </h3>
                <span className="rounded-full bg-[color-mix(in_srgb,var(--secondary,#A8BFA3)_35%,var(--surface,#FFFFFF))] px-2 py-0.5 text-xs font-medium text-[var(--primary,#2F5D50)]">
                  Favori
                </span>
              </div>
              <p className="mt-1 text-sm text-[var(--text-secondary,#6B6B66)]">
                {restaurant.city} · {restaurant.lastVisited}
              </p>
              <p className="mt-2 text-sm leading-6 text-[var(--text-primary,#252525)]">
                {restaurant.note}
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold tracking-wide text-[var(--text-secondary,#6B6B66)] uppercase">
          Récents
        </h2>
        <ul className="space-y-3">
          {others.map((restaurant) => (
            <li
              key={restaurant.id}
              className="rounded-xl border border-[var(--border,#E5E0D8)] bg-[var(--surface,#FFFFFF)] px-4 py-4 shadow-sm"
            >
              <h3 className="text-base font-semibold text-[var(--text-primary,#252525)]">
                {restaurant.name}
              </h3>
              <p className="mt-1 text-sm text-[var(--text-secondary,#6B6B66)]">
                {restaurant.city} · {restaurant.lastVisited}
              </p>
              <p className="mt-2 text-sm leading-6 text-[var(--text-primary,#252525)]">
                {restaurant.note}
              </p>
            </li>
          ))}
        </ul>
      </section>
    </main>
  );
}
