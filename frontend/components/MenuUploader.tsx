"use client";

import { useRef } from "react";

type MenuUploaderProps = {
  file: File | null;
  onFileChange: (file: File | null) => void;
};

export function MenuUploader({ file, onFileChange }: MenuUploaderProps) {
  const inputRef = useRef<HTMLInputElement>(null);

  function clearFile() {
    if (inputRef.current) {
      inputRef.current.value = "";
    }
    onFileChange(null);
  }

  return (
    <section className="space-y-3">
      <h2 className="text-sm font-semibold tracking-wide text-[var(--text-secondary,#6B6B66)] uppercase">
        Menu du restaurant
      </h2>

      {file ? (
        <div className="flex items-center justify-between gap-4 rounded-xl border border-[var(--border,#E5E0D8)] bg-[var(--surface,#FFFFFF)] px-5 py-5 shadow-sm">
          <div className="min-w-0">
            <p className="truncate text-base font-medium text-[var(--text-primary,#252525)]">
              {file.name}
            </p>
            <p className="text-sm text-[var(--text-secondary,#6B6B66)]">
              PDF sélectionné
            </p>
          </div>
          <button
            type="button"
            onClick={clearFile}
            className="shrink-0 rounded-lg border border-[var(--border,#E5E0D8)] px-3 py-2 text-sm font-medium text-[var(--text-primary,#252525)] transition hover:border-[var(--text-secondary,#6B6B66)] hover:bg-[color-mix(in_srgb,var(--text-primary,#252525)_8%,var(--surface,#FFFFFF))]"
          >
            Retirer
          </button>
        </div>
      ) : (
        <label className="flex cursor-pointer flex-col gap-2 rounded-xl border border-dashed border-[var(--border,#E5E0D8)] bg-[var(--surface,#FFFFFF)] px-5 py-8 shadow-sm transition hover:border-[var(--primary,#2F5D50)]">
          <span className="text-base font-medium text-[var(--text-primary,#252525)]">
            Choisir un fichier PDF
          </span>
          <span className="text-sm text-[var(--text-secondary,#6B6B66)]">
            Format accepté : PDF uniquement
          </span>
          <input
            ref={inputRef}
            type="file"
            accept="application/pdf,.pdf"
            className="sr-only"
            onChange={(event) => {
              const next = event.target.files?.[0] ?? null;
              if (
                next &&
                next.type !== "application/pdf" &&
                !next.name.toLowerCase().endsWith(".pdf")
              ) {
                onFileChange(null);
                return;
              }
              onFileChange(next);
            }}
          />
        </label>
      )}
    </section>
  );
}
