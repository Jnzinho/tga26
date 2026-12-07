"use client";

import Link from "next/link";
import { useState } from "react";
import { markWinnerLiveAction, setVotingOpenAction } from "@/app/admin/[token]/actions";
import { Cover } from "@/components/cover";
import { CheckIcon, ChevronRightIcon, HeartIcon, TrophyIcon } from "@/components/icons";
import { Masthead } from "@/components/masthead";
import { primaryButton, quietButton, secondaryButton } from "@/components/ui";
import { categoryOutcome, formatNames, leaderboard, ranks } from "@/lib/stats";
import type { Ballot, Category, Nominee } from "@/lib/types";

interface LiveMarkingProps {
  token: string;
  categories: Category[];
  ballots: Ballot[];
  initialWinners: Record<string, string>;
  votingOpen: boolean;
}

function leaderLine(categories: Category[], ballots: Ballot[], winners: Record<string, string>) {
  const board = leaderboard(categories, ballots, winners);
  const positions = ranks(board);
  const leaders = board.filter((entry, index) => positions[index] === 1 && entry.correct > 0);
  if (leaders.length === 0) return "Ninguém pontuou ainda";
  if (leaders.length === 1) return `${leaders[0].nickname} lidera com ${leaders[0].correct} ${leaders[0].correct === 1 ? "acerto" : "acertos"}`;
  return `Empate entre ${formatNames(leaders.map((entry) => entry.nickname))}`;
}

function predictionCount(category: Category, ballots: Ballot[], nomineeId: string) {
  return ballots.filter((ballot) => {
    const pick = ballot.picks[category.id];
    return pick && !pick.skipped && pick.prediction === nomineeId;
  }).length;
}

export function LiveMarking({ token, categories, ballots, initialWinners, votingOpen }: LiveMarkingProps) {
  const [winners, setWinners] = useState(initialWinners);
  const [selected, setSelected] = useState(() => Math.max(categories.findIndex((category) => !initialWinners[category.id]), 0));
  const [lastScored, setLastScored] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const category = categories[selected];
  const winnerId = winners[category.id];
  const winner = category.nominees.find((nominee) => nominee.id === winnerId);
  const decided = categories.filter((entry) => winners[entry.id]).length;
  const nextUndecided = [...categories.slice(selected + 1), ...categories.slice(0, selected)].find(
    (entry) => !winners[entry.id],
  );

  const lastCategory = lastScored ? categories.find((entry) => entry.id === lastScored) : undefined;
  const justScored = new Set(
    lastCategory && winners[lastCategory.id] ? categoryOutcome(lastCategory, ballots, winners[lastCategory.id]).hits : [],
  );

  async function mark(nomineeId: string | null) {
    const previous = winners;
    const next = { ...winners };
    if (nomineeId) next[category.id] = nomineeId;
    else delete next[category.id];
    setWinners(next);
    setLastScored(nomineeId ? category.id : null);
    setError(null);
    const saved = await markWinnerLiveAction(token, category.id, nomineeId).catch(() => false);
    if (!saved) {
      setWinners(previous);
      setError("Não salvou o vencedor. Confira a conexão e marque de novo");
    }
  }

  const goTo = (categoryId: string) => setSelected(categories.findIndex((entry) => entry.id === categoryId));

  return (
    <>
      <Masthead>
        <Link href={`/admin/${token}`} className="transition-colors duration-150 ease-out hover:text-ink">
          Painel
        </Link>
      </Masthead>

      {votingOpen && (
        <div className="mx-auto flex w-full max-w-7xl flex-wrap items-center justify-between gap-3 px-6 pb-4">
          <p className="text-ink-2">A votação ainda está aberta. Encerre pra ninguém mudar o voto depois de saber o vencedor.</p>
          <form action={setVotingOpenAction.bind(null, token, false)}>
            <button type="submit" className={secondaryButton}>
              Encerrar votação
            </button>
          </form>
        </div>
      )}

      <div className="mx-auto grid w-full max-w-7xl flex-1 gap-8 px-6 pt-4 pb-16 lg:grid-cols-[240px_1fr_280px]">
        <CategoryPicker categories={categories} winners={winners} selected={selected} onSelect={setSelected} />

        <main className="flex min-w-0 flex-col gap-8">
          <div className="flex flex-col gap-2">
            <p className="font-mono text-2xl leading-6 text-yolk">{winner ? "Vencedor marcado" : "Quem levou?"}</p>
            <h1 className="text-4xl leading-tight font-medium sm:text-5xl">{category.namePt}</h1>
            <p className="font-mono text-xl leading-6 text-ink-3 tabular-nums">
              {decided}/{categories.length} categorias decididas
            </p>
            <p className="font-mono text-xl leading-6 text-yolk lg:hidden">{leaderLine(categories, ballots, winners)}</p>
            {error && (
              <p role="alert" className="font-mono text-xl leading-6 text-alert">
                {error}
              </p>
            )}
          </div>

          {winner ? (
            <Outcome
              key={`${category.id}-${winner.id}`}
              category={category}
              winner={winner}
              ballots={ballots}
              onUnmark={() => mark(null)}
            />
          ) : null}

          <section className="flex flex-col gap-3">
            {winner && <h2 className="text-ink-2">Trocar o vencedor</h2>}
            <ul className={`grid gap-4 ${winner ? "grid-cols-4 sm:grid-cols-6" : "grid-cols-2 sm:grid-cols-3 xl:grid-cols-6"}`}>
              {category.nominees.map((nominee) => {
                const isWinner = nominee.id === winnerId;
                const count = predictionCount(category, ballots, nominee.id);
                return (
                  <li key={nominee.id}>
                    <button
                      type="button"
                      onClick={() => mark(nominee.id)}
                      disabled={isWinner}
                      aria-pressed={isWinner}
                      className="group flex w-full flex-col gap-2 text-left disabled:cursor-default"
                    >
                      <span
                        className={`block aspect-[2/3] w-full bg-surface outline-offset-2 transition-[outline-color] duration-150 ease-out ${
                          isWinner ? "outline-3 outline-yolk" : "outline-2 outline-transparent group-hover:outline-ink-3"
                        }`}
                      >
                        <Cover nominee={nominee} />
                      </span>
                      {!winner && (
                        <>
                          <span className="leading-5 font-medium">{nominee.title}</span>
                          <span className="font-mono text-lg leading-4 text-ink-3 tabular-nums">
                            {count} {count === 1 ? "palpite" : "palpites"}
                          </span>
                        </>
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </section>

          {winner &&
            (nextUndecided ? (
              <button type="button" onClick={() => goTo(nextUndecided.id)} className={`${primaryButton} self-start`}>
                Próxima sem vencedor <ChevronRightIcon className="text-sm" />
              </button>
            ) : (
              <div className="flex flex-col items-start gap-3">
                <p className="text-ink-2">Todas as categorias têm vencedor. Libere o resultado no painel.</p>
                <Link href={`/admin/${token}`} className={primaryButton}>
                  Ir pro painel <ChevronRightIcon className="text-sm" />
                </Link>
              </div>
            ))}
        </main>

        <LiveLeaderboard categories={categories} ballots={ballots} winners={winners} justScored={justScored} />
      </div>
    </>
  );
}

interface CategoryPickerProps {
  categories: Category[];
  winners: Record<string, string>;
  selected: number;
  onSelect: (index: number) => void;
}

function CategoryPicker({ categories, winners, selected, onSelect }: CategoryPickerProps) {
  const winnerTitle = (category: Category) =>
    category.nominees.find((nominee) => nominee.id === winners[category.id])?.title;

  return (
    <nav aria-label="Categorias">
      <label className="flex flex-col gap-2 lg:hidden">
        <span className="text-ink-2">Categoria</span>
        <select
          value={selected}
          onChange={(event) => onSelect(Number(event.target.value))}
          className="h-12 w-full border border-line bg-surface px-3 text-ink outline-none focus:border-yolk"
        >
          {categories.map((category, index) => (
            <option key={category.id} value={index}>
              {winners[category.id] ? "✓ " : ""}
              {category.namePt}
            </option>
          ))}
        </select>
      </label>
      <ol className="hidden max-h-[calc(100dvh-160px)] flex-col overflow-y-auto border-t border-line lg:sticky lg:top-4 lg:flex">
        {categories.map((category, index) => {
          const title = winnerTitle(category);
          return (
            <li key={category.id} className="border-b border-line">
              <button
                type="button"
                onClick={() => onSelect(index)}
                aria-current={index === selected ? "true" : undefined}
                className={`flex w-full flex-col gap-1 px-3 py-2 text-left transition-colors duration-150 ease-out ${
                  index === selected ? "bg-raised" : "hover:bg-surface"
                }`}
              >
                <span className="leading-5">{category.namePt}</span>
                <span className={`flex items-center gap-2 truncate font-mono text-lg leading-4 ${title ? "text-yolk" : "text-ink-3"}`}>
                  {title ? (
                    <>
                      <CheckIcon className="text-xs" /> {title}
                    </>
                  ) : (
                    "Pendente"
                  )}
                </span>
              </button>
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

interface OutcomeProps {
  category: Category;
  winner: Nominee;
  ballots: Ballot[];
  onUnmark: () => void;
}

function Outcome({ category, winner, ballots, onUnmark }: OutcomeProps) {
  const outcome = categoryOutcome(category, ballots, winner.id);
  const missed = [...outcome.misses.map((miss) => miss.nickname), ...outcome.blank, ...outcome.skipped];

  return (
    <section className="flex flex-col gap-8">
      <div className="rise flex items-end gap-6">
        <div className="aspect-[2/3] w-28 shrink-0 bg-surface outline-3 outline-offset-4 outline-yolk sm:w-36">
          <Cover nominee={winner} />
        </div>
        <div className="flex min-w-0 flex-col items-start gap-3">
          <h2 className="text-3xl leading-none font-medium sm:text-5xl">{winner.title}</h2>
          {winner.subtitle && <p className="font-mono text-xl leading-6 text-ink-3">{winner.subtitle}</p>}
          <button type="button" onClick={onUnmark} className={`${quietButton} font-mono text-lg`}>
            Desmarcar vencedor
          </button>
        </div>
      </div>

      <div className="rise-late grid gap-8 sm:grid-cols-2">
        <div className="flex flex-col gap-3 border-t border-line pt-4">
          <h3 className="flex items-baseline justify-between gap-2 text-ink-2">
            <span className="flex items-center gap-2">
              <TrophyIcon className="text-xs text-yolk" /> Acertaram
            </span>
            <span className="font-mono text-4xl leading-none text-ink tabular-nums">
              {outcome.hits.length}
              <span className="text-2xl text-ink-3">/{ballots.length}</span>
            </span>
          </h3>
          {outcome.hits.length === 0 ? (
            <p className="text-ink-3">Ninguém cravou</p>
          ) : (
            <ul className="flex flex-wrap gap-2">
              {outcome.hits.map((nickname) => (
                <li key={nickname} className="bg-yolk px-2 py-1 text-screen">
                  {nickname}
                </li>
              ))}
            </ul>
          )}
          {outcome.wishesGranted.length > 0 && (
            <p className="flex items-start gap-2 font-mono text-lg leading-5 text-ink-2">
              <HeartIcon className="mt-0.5 text-xs" /> Torcida realizada: {formatNames(outcome.wishesGranted)}
            </p>
          )}
        </div>

        <div className="flex flex-col gap-3 border-t border-line pt-4">
          <h3 className="flex items-baseline justify-between gap-2 text-ink-2">
            Erraram
            <span className="font-mono text-4xl leading-none text-ink tabular-nums">{missed.length}</span>
          </h3>
          <ul className="flex flex-col">
            {outcome.misses.map((miss) => (
              <li key={miss.nickname} className="flex items-baseline justify-between gap-3 border-b border-line py-1">
                <span>{miss.nickname}</span>
                <span className="truncate font-mono text-lg text-ink-3">apostou em {miss.prediction.title}</span>
              </li>
            ))}
            {outcome.blank.map((nickname) => (
              <li key={nickname} className="flex items-baseline justify-between gap-3 border-b border-line py-1">
                <span>{nickname}</span>
                <span className="font-mono text-lg text-ink-3">sem palpite</span>
              </li>
            ))}
            {outcome.skipped.map((nickname) => (
              <li key={nickname} className="flex items-baseline justify-between gap-3 border-b border-line py-1">
                <span>{nickname}</span>
                <span className="font-mono text-lg text-ink-3">pulou</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

interface LiveLeaderboardProps {
  categories: Category[];
  ballots: Ballot[];
  winners: Record<string, string>;
  justScored: Set<string>;
}

function LiveLeaderboard({ categories, ballots, winners, justScored }: LiveLeaderboardProps) {
  const board = leaderboard(categories, ballots, winners);
  const positions = ranks(board);

  return (
    <aside className="flex flex-col gap-4 lg:sticky lg:top-4 lg:self-start">
      <div className="flex flex-col gap-1">
        <h2 className="text-2xl font-medium">Ranking ao vivo</h2>
        <p className="text-ink-2">{leaderLine(categories, ballots, winners)}</p>
      </div>
      <ol className="flex flex-col border-t border-line">
        {board.map((entry, index) => (
          <li key={entry.nickname} className="grid h-11 grid-cols-[2.5rem_1fr_auto_auto] items-center gap-3 border-b border-line">
            <span
              className={`font-mono text-2xl leading-none tabular-nums ${
                positions[index] === 1 && entry.correct > 0 ? "text-yolk" : "text-ink-3"
              }`}
            >
              {positions[index]}º
            </span>
            <span className="truncate">{entry.nickname}</span>
            <span className="rise font-mono text-lg text-yolk" key={justScored.has(entry.nickname) ? "scored" : "idle"}>
              {justScored.has(entry.nickname) ? "+1" : ""}
            </span>
            <span className="font-mono text-2xl leading-none tabular-nums">
              {entry.correct}
              <span className="text-lg text-ink-3">/{entry.possible}</span>
            </span>
          </li>
        ))}
      </ol>
    </aside>
  );
}
