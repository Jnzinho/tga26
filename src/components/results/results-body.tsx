import type { ReactNode } from "react";
import { categoryResults, insights, leaderboard } from "@/lib/stats";
import type { Ballot, Category, Nominee, PersonalGameWithVoters } from "@/lib/types";
import { CategoryResultCard } from "./category-result";
import { InsightList } from "./insight-list";
import { Leaderboard } from "./leaderboard";
import { PersonalGamesGrid } from "./personal-games";

interface ResultsBodyProps {
  categories: Category[];
  ballots: Ballot[];
  winners: Record<string, string>;
  me?: string;
  personalGames: PersonalGameWithVoters[];
  personalAside?: ReactNode;
  winnerControl?: (categoryId: string) => (nominee: Nominee, isWinner: boolean) => ReactNode;
}

export function Section({ title, children, aside }: { title: string; children: ReactNode; aside?: ReactNode }) {
  return (
    <section className="flex flex-col gap-6">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-3xl font-medium">{title}</h2>
        {aside && <div className="font-mono text-xl text-ink-3">{aside}</div>}
      </div>
      {children}
    </section>
  );
}

export function ResultsBody({ categories, ballots, winners, me, personalGames, personalAside, winnerControl }: ResultsBodyProps) {
  const decidedCount = categories.filter((category) => winners[category.id]).length;
  const results = categoryResults(categories, ballots, winners);

  return (
    <>
      {decidedCount > 0 && (
        <Section title="Ranking" aside={`${decidedCount}/${categories.length} categorias decididas`}>
          <Leaderboard entries={leaderboard(categories, ballots, winners)} me={me} />
        </Section>
      )}

      <Section title="Curiosidades">
        <InsightList insights={insights(categories, ballots, winners)} />
      </Section>

      {(personalGames.length > 0 || personalAside) && (
        <Section title="Meu Jogo do Ano" aside={personalAside}>
          {personalGames.length > 0 ? (
            <PersonalGamesGrid games={personalGames} />
          ) : (
            <p className="text-ink-2">Ninguém escolheu o próprio jogo do ano ainda</p>
          )}
        </Section>
      )}

      <Section title="Categorias">
        <div className="grid gap-x-12 gap-y-12 lg:grid-cols-2">
          {results.map((result) => (
            <CategoryResultCard
              key={result.category.id}
              result={result}
              winnerControl={winnerControl?.(result.category.id)}
            />
          ))}
        </div>
      </Section>
    </>
  );
}
