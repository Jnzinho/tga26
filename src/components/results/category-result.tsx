import type { ReactNode } from "react";
import { Cover } from "@/components/cover";
import { HeartIcon, TrophyIcon } from "@/components/icons";
import { formatNames, type CategoryResult, type Tally } from "@/lib/stats";
import type { Nominee } from "@/lib/types";

interface CategoryResultCardProps {
  result: CategoryResult;
  winnerControl?: (nominee: Nominee, isWinner: boolean) => ReactNode;
}

function Bar({ count, total, tone }: { count: number; total: number; tone: "yolk" | "ink" }) {
  const width = total === 0 ? 0 : (count / total) * 100;
  return (
    <div className="h-2 w-full bg-raised">
      <div className={`h-full ${tone === "yolk" ? "bg-yolk" : "bg-ink-2"}`} style={{ width: `${width}%` }} />
    </div>
  );
}

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

export function CategoryResultCard({ result, winnerControl }: CategoryResultCardProps) {
  const wishTotal = result.wishes.reduce((sum, entry) => sum + entry.count, 0);
  const rows = result.predictions
    .map((prediction) => ({
      prediction,
      wish: result.wishes.find((wish) => wish.nominee.id === prediction.nominee.id) as Tally,
    }))
    .sort((a, b) => b.prediction.count - a.prediction.count || b.wish.count - a.wish.count);

  return (
    <section className="flex flex-col gap-4">
      <header className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-line pb-3">
        <h3 className="text-2xl font-medium">{result.category.namePt}</h3>
        <p className="font-mono text-lg text-ink-3">
          {plural(result.predictionCount, "palpite", "palpites")}
          {result.skippedBy.length > 0 && `, ${plural(result.skippedBy.length, "pulou", "pularam")}`}
        </p>
      </header>

      <ul className="flex flex-col gap-2">
        {rows.map(({ prediction, wish }) => {
          const nominee = prediction.nominee;
          const isWinner = result.winner?.id === nominee.id;
          return (
            <li
              key={nominee.id}
              className={`grid grid-cols-[40px_1fr] gap-3 p-2 sm:grid-cols-[40px_1fr_auto] ${
                isWinner ? "bg-surface outline-2 outline-yolk" : ""
              }`}
            >
              <div className="h-[60px] w-10 bg-surface">
                <Cover nominee={nominee} className="text-base" />
              </div>
              <div className="flex min-w-0 flex-col gap-2">
                <p className="flex flex-wrap items-center gap-x-3 leading-5 font-medium">
                  {nominee.title}
                  {isWinner && (
                    <span className="flex items-center gap-1 font-mono text-lg text-yolk">
                      <TrophyIcon className="text-xs" /> Venceu
                    </span>
                  )}
                </p>
                <div className="grid grid-cols-[1fr_3rem] items-center gap-x-3 gap-y-1 font-mono text-lg leading-4">
                  <Bar count={prediction.count} total={result.predictionCount} tone="yolk" />
                  <span className="flex items-center gap-1 text-yolk tabular-nums">
                    <TrophyIcon className="text-xs" /> {prediction.count}
                  </span>
                  <Bar count={wish.count} total={wishTotal} tone="ink" />
                  <span className="flex items-center gap-1 text-ink-2 tabular-nums">
                    <HeartIcon className="text-xs" /> {wish.count}
                  </span>
                </div>
                {prediction.voters.length > 0 && (
                  <p className="font-mono text-lg leading-5 text-ink-3">Palpite: {formatNames(prediction.voters)}</p>
                )}
                {wish.voters.length > 0 && (
                  <p className="font-mono text-lg leading-5 text-ink-3">Torcida: {formatNames(wish.voters)}</p>
                )}
              </div>
              {winnerControl && <div className="col-span-2 sm:col-span-1">{winnerControl(nominee, isWinner)}</div>}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
