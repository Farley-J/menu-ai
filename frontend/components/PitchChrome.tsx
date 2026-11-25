"use client";

import type { ReactNode } from "react";
import { PitchNav } from "@/components/PitchNav";

type PitchChromeProps = {
  children: ReactNode;
};

export function PitchChrome({ children }: PitchChromeProps) {
  return (
    <>
      <PitchNav />
      <div className="flex min-h-full flex-1 flex-col">{children}</div>
    </>
  );
}
