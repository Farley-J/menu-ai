"use client";

import { useState } from "react";
import { PITCH_PLANS } from "@/lib/pitch-data";

export function PricingPanel() {
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);

  return (
    <div className="mx-auto w-full max-w-3xl">
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PITCH_PLANS.map((plan) => {
          const selected = selectedPlanId === plan.id;
          return (
            <li
              key={plan.id}
              className={`flex flex-col rounded-xl border bg-[var(--surface,#FFFFFF)] p-4 shadow-sm transition ${
                selected
                  ? "border-[var(--primary,#2F5D50)] border-2"
                  : "border-[var(--border,#E5E0D8)]"
              }`}
            >
              <p className="text-xs font-semibold tracking-wide text-[var(--accent,#D97757)] uppercase">
                {plan.persona}
              </p>
              <h2 className="mt-2 text-lg font-semibold text-[var(--text-primary,#252525)]">
                {plan.name}
              </h2>
              <p className="mt-3 text-2xl font-semibold tracking-tight text-[var(--primary,#2F5D50)]">
                {plan.priceLabel}
              </p>
              <p className="mt-1 text-sm text-[var(--text-secondary,#6B6B66)]">
                {plan.periodLabel}
              </p>
              <ul className="mt-4 flex-1 space-y-2">
                {plan.features.map((feature) => (
                  <li
                    key={feature}
                    className="text-sm leading-6 text-[var(--text-primary,#252525)]"
                  >
                    <span
                      className="mr-2 text-[var(--primary,#2F5D50)]"
                      aria-hidden="true"
                    >
                      •
                    </span>
                    {feature}
                  </li>
                ))}
              </ul>
              <button
                type="button"
                aria-pressed={selected}
                onClick={() => setSelectedPlanId(plan.id)}
                className="mt-5 w-full rounded-lg border border-[var(--border,#E5E0D8)] px-4 py-2.5 text-sm font-semibold text-[var(--text-primary,#252525)] transition hover:border-[var(--primary,#2F5D50)]"
              >
                Choisir
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
