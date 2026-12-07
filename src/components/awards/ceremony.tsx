"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { Cover } from "@/components/cover";
import { ChevronLeftIcon, ChevronRightIcon, HeartIcon, SpotIcon } from "@/components/icons";
import { Keycap } from "@/components/keycap";
import { PsxCow } from "@/components/psx-cow";
import { primaryButton, quietButton } from "@/components/ui";
import { PersonalGamesGrid } from "@/components/results/personal-games";
import { formatNames, type CommitteeResult } from "@/lib/stats";
import type { PersonalGameWithVoters } from "@/lib/types";

type Slide =
  | { kind: "intro" }
  | { kind: "nominees"; index: number }
  | { kind: "winner"; index: number }
  | { kind: "personal" }
  | { kind: "finale" };

interface CeremonyProps {
  awards: CommitteeResult[];
  committeeSize: number;
  personalGames: PersonalGameWithVoters[];
}

function buildSlides(count: number, hasPersonalGames: boolean): Slide[] {
  return [
    { kind: "intro" },
    ...Array.from({ length: count }, (_, index) => [
      { kind: "nominees" as const, index },
      { kind: "winner" as const, index },
    ]).flat(),
    ...(hasPersonalGames ? [{ kind: "personal" as const }] : []),
    { kind: "finale" },
  ];
}

function isControl(target: EventTarget | null) {
  return target instanceof HTMLElement && ["BUTTON", "A", "INPUT"].includes(target.tagName);
}

export function Ceremony({ awards, committeeSize, personalGames }: CeremonyProps) {
  const slides = buildSlides(awards.length, personalGames.length > 0);
  const [position, setPosition] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const slide = slides[position];
  const last = slides.length - 1;

  const go = useCallback((delta: number) => setPosition((current) => Math.min(Math.max(current + delta, 0), last)), [last]);

  const toggleFullscreen = useCallback(() => {
    if (document.fullscreenElement) document.exitFullscreen();
    else stageRef.current?.requestFullscreen().catch(() => {});
  }, []);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey) return;
      if (["ArrowRight", "PageDown", " ", "Enter"].includes(event.key)) {
        if (event.key !== "ArrowRight" && isControl(event.target)) return;
        event.preventDefault();
        go(1);
      }
      if (["ArrowLeft", "PageUp"].includes(event.key)) {
        event.preventDefault();
        go(-1);
      }
      if (event.key.toLowerCase() === "f") toggleFullscreen();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [go, toggleFullscreen]);

  const award = slide.kind === "nominees" || slide.kind === "winner" ? awards[slide.index] : undefined;

  return (
    <div
      ref={stageRef}
      className="ceremony relative flex min-h-[calc(100dvh-2*var(--bezel))] flex-col bg-screen"
    >
      <div className="crt-inner" aria-hidden="true" />
      <header className="flex h-16 items-center justify-between gap-4 px-6">
        <span className="flex items-center gap-2 font-medium">
          <SpotIcon className="text-xl text-yolk" /> Vaca Amarela Awards 2026
        </span>
        <div className="flex items-center gap-6 font-mono text-xl text-ink-3">
          {award && (
            <span className="tabular-nums">
              {String(awards.indexOf(award) + 1).padStart(2, "0")}/{awards.length}
            </span>
          )}
          <button type="button" onClick={toggleFullscreen} className="flex items-center gap-2 transition-colors duration-150 ease-out hover:text-ink">
            Tela cheia <Keycap>F</Keycap>
          </button>
          <Link href="/admin" className="transition-colors duration-150 ease-out hover:text-ink">
            Sair
          </Link>
        </div>
      </header>

      <main key={position} className="flex flex-1 flex-col justify-center px-6 py-8">
        {slide.kind === "intro" && <Intro />}
        {slide.kind === "nominees" && award && <Nominees award={award} />}
        {slide.kind === "winner" && award && <Winner award={award} committeeSize={committeeSize} />}
        {slide.kind === "personal" && <PersonalGames games={personalGames} />}
        {slide.kind === "finale" && <Finale awards={awards} />}
      </main>

      <footer className="flex h-16 items-center justify-between gap-4 px-6">
        <button type="button" onClick={() => go(-1)} disabled={position === 0} className={`${quietButton} disabled:invisible`}>
          <ChevronLeftIcon className="text-sm" /> Voltar <Keycap>←</Keycap>
        </button>
        {position < last && (
          <button type="button" onClick={() => go(1)} className={primaryButton}>
            {slide.kind === "nominees" ? "Abrir o envelope" : slide.kind === "intro" ? "Começar" : "Próxima"}
            <ChevronRightIcon className="text-sm" />
          </button>
        )}
      </footer>
    </div>
  );
}

function Intro() {
  return (
    <div className="mx-auto grid w-full max-w-6xl items-center gap-8 lg:grid-cols-[1fr_1.2fr]">
      <div className="rise flex flex-col gap-4">
        <p className="font-mono text-2xl leading-6 text-yolk">Premiação do grupo</p>
        <h1 className="text-6xl leading-none font-medium sm:text-7xl">Vaca Amarela Awards</h1>
      </div>
      <PsxCow className="aspect-[4/3] w-full" resolution={220} />
    </div>
  );
}

function Nominees({ award }: { award: CommitteeResult }) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10">
      <div className="rise flex flex-col gap-2">
        <p className="font-mono text-2xl leading-6 text-yolk">Os indicados</p>
        <h1 className="text-5xl leading-none font-medium sm:text-6xl">{award.category.namePt}</h1>
      </div>
      <ul className="rise-late grid grid-cols-3 gap-4 sm:grid-cols-6">
        {award.category.nominees.map((nominee) => (
          <li key={nominee.id} className="flex flex-col gap-2">
            <div className="aspect-[2/3] bg-surface">
              <Cover nominee={nominee} />
            </div>
            <p className="leading-5 font-medium">{nominee.title}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}

function Winner({ award, committeeSize }: { award: CommitteeResult; committeeSize: number }) {
  const shared = award.winners.length > 1;
  const official = award.officialWinner;
  const agrees = official && award.winners.some((entry) => entry.nominee.id === official.id);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-8">
      <div className="rise flex flex-col gap-2">
        <p className="font-mono text-2xl leading-6 text-yolk">
          {shared ? "Empate, a vaca amarela vai para" : "E a vaca amarela vai para"}
        </p>
        <p className="text-ink-2">{award.category.namePt}</p>
      </div>
      <div className="rise-late flex flex-wrap items-end gap-10">
        {award.winners.map((entry) => (
          <div key={entry.nominee.id} className="flex flex-col gap-6 sm:flex-row sm:items-end">
            <div className="aspect-[2/3] w-48 shrink-0 bg-surface outline-3 outline-offset-4 outline-yolk sm:w-60">
              <Cover nominee={entry.nominee} />
            </div>
            <div className="flex max-w-xl flex-col gap-4">
              <h1 className="text-5xl leading-none font-medium sm:text-6xl">{entry.nominee.title}</h1>
              {entry.nominee.subtitle && <p className="font-mono text-2xl leading-6 text-ink-3">{entry.nominee.subtitle}</p>}
              <p className="flex items-baseline gap-3">
                <span className="font-mono text-6xl leading-none tabular-nums">
                  {entry.wishes}
                  <span className="text-3xl text-ink-3">/{committeeSize}</span>
                </span>
                <span className="flex items-center gap-2 text-ink-2">
                  <HeartIcon className="text-xs" /> torcidas
                </span>
              </p>
              <p className="font-mono text-xl leading-6 text-ink-2">Torcida de {formatNames(entry.wishVoters)}</p>
            </div>
          </div>
        ))}
      </div>
      <div className="rise-late flex flex-col gap-1 font-mono text-xl leading-6 text-ink-3">
        {award.tieBrokenByPredictions && <p>Empate na torcida, decidido pelo palpite</p>}
        {official && <p>{agrees ? "O TGA concordou com o comitê" : `No TGA quem levou foi ${official.title}`}</p>}
      </div>
    </div>
  );
}

function PersonalGames({ games }: { games: PersonalGameWithVoters[] }) {
  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10">
      <div className="rise flex flex-col gap-2">
        <p className="font-mono text-2xl leading-6 text-yolk">Fora da competição</p>
        <h1 className="text-5xl leading-none font-medium sm:text-6xl">O jogo do ano de cada um</h1>
      </div>
      <div className="rise-late">
        <PersonalGamesGrid games={games} />
      </div>
    </div>
  );
}

function Finale({ awards }: { awards: CommitteeResult[] }) {
  const decided = awards.filter((award) => award.officialWinner);
  const agreed = decided.filter((award) =>
    award.winners.some((entry) => entry.nominee.id === award.officialWinner!.id),
  ).length;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col gap-10">
      <div className="rise flex flex-col gap-2">
        <p className="font-mono text-2xl leading-6 text-yolk">Vaca Amarela Awards 2026</p>
        <h1 className="text-5xl leading-none font-medium sm:text-6xl">Os vencedores</h1>
        {decided.length > 0 && (
          <p className="text-lg text-ink-2">
            O TGA concordou com o comitê em {agreed} de {decided.length} categorias
          </p>
        )}
      </div>
      <ul className="rise-late grid gap-x-8 gap-y-4 sm:grid-cols-2 lg:grid-cols-3">
        {awards.map((award) => (
          <li key={award.category.id} className="flex items-center gap-3 border-t border-line pt-3">
            <div className="h-[60px] w-10 shrink-0 bg-surface">
              <Cover nominee={award.winners[0].nominee} className="text-base" />
            </div>
            <div className="flex min-w-0 flex-col gap-1">
              <span className="font-mono text-lg leading-4 text-ink-3">{award.category.namePt}</span>
              <span className="truncate leading-5 font-medium">
                {award.winners.map((entry) => entry.nominee.title).join(" e ")}
              </span>
            </div>
          </li>
        ))}
      </ul>
    </div>
  );
}
