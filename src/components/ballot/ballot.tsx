"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { savePickAction, setPersonalSkippedAction, type SaveResult } from "@/app/actions";
import { HeartIcon, TrophyIcon } from "@/components/icons";
import { Masthead } from "@/components/masthead";
import { isPersonalAnswered } from "@/lib/personal";
import { EMPTY_PICK, isUnfinished, pickStatus } from "@/lib/picks";
import type { Category, PersonalPick, Pick } from "@/lib/types";
import { BallotNav, type SaveStatus } from "./ballot-nav";
import { BallotSummary } from "./ballot-summary";
import { NomineeCard } from "./nominee-card";
import { PERSONAL_LABEL, PersonalStep } from "./personal-step";
import { ProgressTrack, type TrackItem } from "./progress-track";

interface BallotProps {
  categories: Category[];
  nickname: string;
  initialPicks: Record<string, Pick>;
  initialPersonal: PersonalPick;
  votingOpen: boolean;
  ceremonyLabel: string;
}

const SUMMARY = -1;
const PERSONAL_ID = "meu-jogo-do-ano";

function firstUnfinished(categories: Category[], picks: Record<string, Pick>, personal: PersonalPick) {
  const index = categories.findIndex((category) => isUnfinished(picks[category.id]));
  if (index !== -1) return index;
  return isPersonalAnswered(personal) ? SUMMARY : categories.length;
}

function isTyping(target: EventTarget | null) {
  return (
    target instanceof HTMLElement &&
    (target.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(target.tagName))
  );
}

export function Ballot({ categories, nickname, initialPicks, initialPersonal, votingOpen, ceremonyLabel }: BallotProps) {
  const [picks, setPicks] = useState(initialPicks);
  const [personal, setPersonal] = useState(initialPersonal);
  const [step, setStep] = useState(() =>
    votingOpen ? firstUnfinished(categories, initialPicks, initialPersonal) : SUMMARY,
  );
  const [save, setSave] = useState<SaveStatus>({ kind: "idle" });
  const latestSave = useRef(0);
  const isFirstRender = useRef(true);

  const personalStep = categories.length;
  const stepCount = categories.length + 1;
  const goTo = (index: number) => setStep(index >= stepCount ? SUMMARY : Math.max(index, 0));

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
      if (event.key === "ArrowRight") setStep((current) => (current + 1 >= stepCount ? SUMMARY : current + 1));
      if (event.key === "ArrowLeft") setStep((current) => Math.max(current - 1, 0));
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [step, stepCount]);

  async function track(request: () => Promise<SaveResult>) {
    const requestId = ++latestSave.current;
    setSave({ kind: "saving" });
    try {
      const result = await request();
      if (requestId !== latestSave.current) return;
      setSave(result.ok ? { kind: "saved" } : { kind: "error", message: result.error });
    } catch {
      if (requestId === latestSave.current) {
        setSave({ kind: "error", message: "Não salvou. Confira a conexão e marque de novo" });
      }
    }
  }

  function persist(categoryId: string, pick: Pick) {
    setPicks((current) => ({ ...current, [categoryId]: pick }));
    return track(() => savePickAction(categoryId, pick));
  }

  const onPersonalSaved = useCallback((saved: PersonalPick) => {
    setPersonal(saved);
    setSave({ kind: "saved" });
  }, []);

  const trackItems: TrackItem[] = [
    ...categories.map((category) => ({
      id: category.id,
      label: category.namePt,
      status: pickStatus(picks[category.id]),
    })),
    {
      id: PERSONAL_ID,
      label: PERSONAL_LABEL,
      status: personal.skipped ? "skipped" : personal.game ? "done" : "empty",
    },
  ];

  if (step === SUMMARY) {
    return (
      <>
        <Masthead>
          <span>{nickname}</span>
        </Masthead>
        <BallotSummary
          categories={categories}
          picks={picks}
          personal={personal}
          votingOpen={votingOpen}
          ceremonyLabel={ceremonyLabel}
          onEdit={goTo}
        />
      </>
    );
  }

  const isPersonal = step === personalStep;
  const category = isPersonal ? null : categories[step];
  const pick = category ? (picks[category.id] ?? EMPTY_PICK) : EMPTY_PICK;

  const toggle = (field: "prediction" | "wish", nomineeId: string) => {
    if (!category) return;
    persist(category.id, { ...pick, skipped: false, [field]: pick[field] === nomineeId ? null : nomineeId });
  };

  const toggleSkip = () => {
    if (isPersonal) {
      const skipped = !personal.skipped;
      setPersonal({ skipped, game: null });
      track(() => setPersonalSkippedAction(skipped));
      if (skipped) goTo(step + 1);
      return;
    }
    if (!category) return;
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
        <ProgressTrack items={trackItems} current={step} onSelect={goTo} />

        {isPersonal || !category ? (
          <PersonalStep key={personal.game?.id ?? "empty"} pick={personal} votingOpen={votingOpen} onSaved={onPersonalSaved} />
        ) : (
          <>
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
          </>
        )}
      </main>

      <BallotNav
        status={save}
        votingOpen={votingOpen}
        isFirst={step === 0}
        skipped={isPersonal ? personal.skipped : pick.skipped}
        nextLabel={isPersonal ? "Meu voto" : "Próxima"}
        onPrevious={() => goTo(step - 1)}
        onToggleSkip={toggleSkip}
        onNext={() => goTo(step + 1)}
      />
    </>
  );
}
