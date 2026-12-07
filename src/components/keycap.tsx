import type { ReactNode } from "react";

export function Keycap({ children }: { children: ReactNode }) {
  return (
    <kbd className="hidden h-6 min-w-6 items-center justify-center border border-line bg-raised px-1 font-mono text-lg leading-none text-ink-3 lg:inline-flex">
      {children}
    </kbd>
  );
}
