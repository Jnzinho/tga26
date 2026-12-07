import type { ReactNode } from "react";
import { PsxCow } from "./psx-cow";

interface TitleScreenProps {
  eyebrow: string;
  title: string;
  children: ReactNode;
}

export function TitleScreen({ eyebrow, title, children }: TitleScreenProps) {
  return (
    <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-8 px-6 py-12 lg:grid-cols-[1fr_1.1fr] lg:gap-12">
      <PsxCow className="aspect-[4/3] w-full lg:order-2" resolution={200} />
      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-4">
          <p className="font-mono text-2xl leading-6 text-yolk">{eyebrow}</p>
          <h1 className="text-5xl leading-none font-medium sm:text-6xl">{title}</h1>
        </div>
        {children}
      </div>
    </main>
  );
}
