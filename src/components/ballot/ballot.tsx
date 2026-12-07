"use client";

import { useEffect, useRef, useState } from "react";
import { savePickAction } from "@/app/actions";
import { ChevronLeftIcon, ChevronRightIcon, HeartIcon, SkipIcon, TrophyIcon } from "@/components/icons";
import { Keycap } from "@/components/keycap";
import { Masthead } from "@/components/masthead";
import { primaryButton, quietButton } from "@/components/ui";
import { EMPTY_PICK, isUnfinished } from "@/lib/picks";
import type { Category, Pick } from "@/lib/types";
import { BallotSummary } from "./ballot-summary";
import { NomineeCard } from "./nominee-card";
import { ProgressTrack } from "./progress-track";

type SaveStatus = { kind: "idle" | "saving" | "saved" } | { kind: "error"; message: string };

interface BallotProps {
  categories: Category[];
  nickname: string;
  initialPicks: Record<string, Pick>;
  votingOpen: boolean;
  ceremonyLabel: string;
}

const SUMMARY = -1;

function firstUnfinished(categories: Category[], picks: Record<string, Pick>) {
  const index = categories.findIndex((category) => isUnfinished(picks[category.id]));
  return index === -1 ? SUMMARY : index;
}

function isTyping(target: EventTarget | null) {
  return target instanceof HTMLElement && (target.isContentEditable || ["INPUT", "TEXTAREA"].includes(target.tagName));
}

export function Ballot({ categories, nickname, initialPicks, votingOpen, ceremonyLabel }: BallotProps) {
  const [picks, setPicks] = useState(initialPicks);
  const [step, setStep] = useState(() => (votingOpen ? firstUnfinished(categories, initialPicks) : SUMMARY));
  const [save, setSave] = useState<SaveStatus>({ kind: "idle" });
  const latestSave = useRef(0);
  const isFirstRender = useRef(true);

  const goTo = (index: number) => setStep(index >= categories.length ? SUMMARY : Math.max(index, 0));

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    window.scrollTo({ top: 0 });
  }, [step]);

  useEffect(() => {
    if (step === SUMMARY) return;
    const onKey = (event: KeyboardEvent) => {
      if (event.metaKey || event.ctrlKey || event.altKey || isTyping(event.target)) return;
      if (event.key === "ArrowRight") setStep((current) => (current + 1 >= categories.length ? SUMMARY : current + 1));
      if (event.key === "ArrowLeft") setStep((current) => Math.max(current - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, categories.length]);

  async function persist(categoryId: string, pick: Pick) {
    setPicks((current) => ({ ...current, [categoryId]: pick }));
    const requestId = ++latestSave.current;
    setSave({ kind: "saving" });
    try {
      const result = await savePickAction(categoryId, pick);
      if (requestId !== latestSave.current) return;
      setSave(result.ok ? { kind: "saved" } : { kind: "error", message: result.error });
    } catch {
      if (requestId === latestSave.current) {
        setSave({ kind: "error", message: "Não salvou. Confira a conexão e marque de novo" });
      }
    }
  }

  if (step === SUMMARY) {
    return (
      <>
        <Masthead>
          <span>{nickname}</span>
        </Masthead>
        <BallotSummary
          categories={categories}
          picks={picks}
          votingOpen={votingOpen}
          ceremonyLabel={ceremonyLabel}
          onEdit={goTo}
        />
      </>
    );
  }

  const category = categories[step];
  const pick = picks[category.id] ?? EMPTY_PICK;
  const isLast = step === categories.length - 1;

  const toggle = (field: "prediction" | "wish", nomineeId: string) =>
    persist(category.id, { ...pick, skipped: false, [field]: pick[field] === nomineeId ? null : nomineeId });

  const toggleSkip = () => {
    if (pick.skipped) {
      persist(category.id, EMPTY_PICK);
      return;
    }
    persist(category.id, { prediction: null, wish: null, skipped: true });
    goTo(step + 1);
  };

  return (
    <>
      <Masthead>
        <span className="hidden sm:inline">{nickname}</span>
        <button type="button" onClick={() => setStep(SUMMARY)} className="transition-colors duration-150 ease-out hover:text-ink">
          Meu voto
        </button>
      </Masthead>

      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-6 pt-4 pb-40">
        <ProgressTrack categories={categories} picks={picks} current={step} onSelect={goTo} />

        <div className="flex flex-col gap-2">
          <h1 className="text-4xl leading-tight font-medium sm:text-5xl">{category.namePt}</h1>
          <p className="max-w-prose text-lg leading-7 text-ink-2">{category.description}</p>
          {category.link && (
            <a
              href={category.link.href}
              target="_blank"
              rel="noopener noreferrer"
              className="self-start font-mono text-xl leading-6 text-yolk underline underline-offset-4 transition-colors duration-150 ease-out hover:text-ink"
            >
              {category.link.label}
            </a>
          )}
          {category.note && <p className="max-w-prose font-mono text-xl leading-6 text-ink-3">{category.note}</p>}
        </div>

        {pick.skipped ? (
          <p className="text-ink-2">Categoria pulada, não conta no seu placar</p>
        ) : (
          <dl className="flex flex-wrap gap-x-8 gap-y-2 font-mono text-xl leading-6 text-ink-2">
            <div className="flex items-center gap-2">
              <dt className="flex items-center gap-2 text-yolk">
                <TrophyIcon className="text-sm" /> Palpite
              </dt>
              <dd>quem você acha que leva</dd>
            </div>
            <div className="flex items-center gap-2">
              <dt className="flex items-center gap-2 text-ink">
                <HeartIcon className="text-sm" /> Torcida
              </dt>
              <dd>quem você queria que levasse</dd>
            </div>
          </dl>
        )}

        <ul
          className={`grid grid-cols-2 gap-x-4 gap-y-8 transition-opacity duration-150 ease-out sm:grid-cols-3 lg:grid-cols-6 ${
            pick.skipped ? "opacity-40" : ""
          }`}
        >
          {category.nominees.map((nominee) => (
            <NomineeCard
              key={nominee.id}
              nominee={nominee}
              isPrediction={pick.prediction === nominee.id}
              isWish={pick.wish === nominee.id}
              disabled={!votingOpen}
              onPredict={() => toggle("prediction", nominee.id)}
              onWish={() => toggle("wish", nominee.id)}
            />
          ))}
        </ul>
      </main>

      <nav
        aria-label="Navegação entre categorias"
        className="fixed right-(--bezel) bottom-(--bezel) left-(--bezel) z-40 border-t border-line bg-screen"
      >
        <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
          <SaveIndicator status={save} votingOpen={votingOpen} />
          <div className="grid grid-cols-3 items-center gap-2">
            <button
              type="button"
              onClick={() => goTo(step - 1)}
              disabled={step === 0}
              className={`${quietButton} h-12 justify-self-start disabled:invisible`}
            >
              <ChevronLeftIcon className="text-sm" /> Anterior <Keycap>←</Keycap>
            </button>
            <button
              type="button"
              onClick={toggleSkip}
              disabled={!votingOpen}
              className={`${quietButton} h-12 justify-self-center disabled:invisible`}
            >
              <SkipIcon className="text-sm" /> {pick.skipped ? "Desfazer pulo" : "Pular"}
            </button>
            <div className="flex items-center gap-3 justify-self-end">
              <Keycap>→</Keycap>
              <button type="button" onClick={() => goTo(step + 1)} className={primaryButton}>
                {isLast ? "Meu voto" : "Próxima"} <ChevronRightIcon className="text-sm" />
              </button>
            </div>
          </div>
        </div>
      </nav>
    </>
  );
}

function SaveIndicator({ status, votingOpen }: { status: SaveStatus; votingOpen: boolean }) {
  const text = !votingOpen
    ? "Votação encerrada, o voto não muda mais"
    : {
        idle: "Cada marcação salva na hora",
        saving: "Salvando",
        saved: "Salvo",
        error: status.kind === "error" ? status.message : "",
      }[status.kind];
  return (
    <p
      role="status"
      className={`text-center font-mono text-lg leading-5 ${status.kind === "error" ? "text-alert" : "text-ink-3"}`}
    >
      {text}
    </p>
  );
}
