"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { loadPitchNavOpen, savePitchNavOpen } from "@/lib/pitch-storage";

const NAV_LINKS = [
  { href: "/", label: "Accueil" },
  { href: "/history", label: "Historique" },
  { href: "/saved", label: "Plats sauvegardés" },
  { href: "/pricing", label: "Offres" },
] as const;

export function PitchNav() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [ready, setReady] = useState(false);
  const pathRef = useRef(pathname);

  useEffect(() => {
    setOpen(loadPitchNavOpen());
    setReady(true);
  }, []);

  useEffect(() => {
    if (!ready) {
      return;
    }
    if (pathRef.current !== pathname) {
      pathRef.current = pathname;
      setOpen(false);
      savePitchNavOpen(false);
    }
  }, [pathname, ready]);

  function setNavOpen(next: boolean) {
    setOpen(next);
    savePitchNavOpen(next);
  }

  if (!ready || pathname === "/analyzing") {
    return null;
  }

  return (
    <>
      <button
        type="button"
        aria-expanded={open}
        aria-controls="pitch-side-nav"
        aria-label={open ? "Fermer le menu" : "Ouvrir le menu"}
        onClick={() => setNavOpen(!open)}
        className="fixed top-4 left-4 z-50 flex size-11 items-center justify-center rounded-full border border-[var(--border,#E5E0D8)] bg-[var(--surface,#FFFFFF)] text-[var(--text-primary,#252525)] shadow-sm transition hover:border-[var(--primary,#2F5D50)]"
      >
        {open ? (
          <span aria-hidden="true" className="text-xl leading-none">
            ×
          </span>
        ) : (
          <span aria-hidden="true" className="flex flex-col gap-1.5">
            <span className="block h-0.5 w-4 rounded-full bg-current" />
            <span className="block h-0.5 w-4 rounded-full bg-current" />
            <span className="block h-0.5 w-4 rounded-full bg-current" />
          </span>
        )}
      </button>

      {open && (
        <button
          type="button"
          aria-label="Fermer le menu"
          className="fixed inset-0 z-40 bg-[color-mix(in_srgb,var(--text-primary,#252525)_35%,transparent)]"
          onClick={() => setNavOpen(false)}
        />
      )}

      <aside
        id="pitch-side-nav"
        aria-hidden={!open}
        className={`fixed top-0 left-0 z-50 flex h-full w-64 flex-col border-r border-[var(--border,#E5E0D8)] bg-[var(--surface,#FFFFFF)] pt-20 pb-6 shadow-lg transition-transform duration-300 ease-out ${
          open ? "translate-x-0" : "-translate-x-full pointer-events-none"
        }`}
      >
        <p className="px-5 text-xs font-semibold tracking-[0.14em] text-[var(--accent,#D97757)] uppercase">
          Navigation
        </p>
        <nav className="mt-4 flex flex-col gap-1 px-3" aria-label="Pages pitch">
          {NAV_LINKS.map((link) => {
            const active =
              link.href === "/"
                ? pathname === "/"
                : pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  active
                    ? "bg-[color-mix(in_srgb,var(--secondary,#A8BFA3)_35%,var(--surface,#FFFFFF))] text-[var(--primary,#2F5D50)]"
                    : "text-[var(--text-primary,#252525)] hover:bg-[color-mix(in_srgb,var(--text-primary,#252525)_5%,var(--surface,#FFFFFF))]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
      </aside>
    </>
  );
}
