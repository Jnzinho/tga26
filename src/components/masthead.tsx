import Link from "next/link";
import type { ReactNode } from "react";
import { SpotIcon } from "./icons";

export function Masthead({ children }: { children?: ReactNode }) {
  return (
    <header className="mx-auto flex h-16 w-full max-w-6xl items-center justify-between gap-4 px-6">
      <Link href="/" className="flex items-center gap-2 text-lg font-medium">
        <SpotIcon className="text-xl text-yolk" />
        Bolão TGA Vaca Amarela
      </Link>
      <div className="flex items-center gap-6 font-mono text-xl text-ink-2">{children}</div>
    </header>
  );
}
