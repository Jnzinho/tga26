import { ranks, type ScoreEntry } from "@/lib/stats";

export function Leaderboard({ entries, me }: { entries: ScoreEntry[]; me?: string }) {
  const positions = ranks(entries);

  return (
    <ol className="flex flex-col border-t border-line">
      {entries.map((entry, index) => {
        const rank = positions[index];
        const isMe = entry.nickname === me;
        return (
          <li
            key={entry.nickname}
            className={`grid h-14 grid-cols-[3rem_1fr_auto_auto] items-center gap-4 border-b border-line px-3 ${
              isMe ? "bg-surface" : ""
            }`}
          >
            <span className={`font-mono text-3xl leading-none tabular-nums ${rank === 1 ? "text-yolk" : "text-ink-3"}`}>
              {rank}º
            </span>
            <span className="truncate font-medium">
              {entry.nickname}
              {isMe && <span className="ml-2 font-mono text-lg text-ink-3">você</span>}
            </span>
            <span className="hidden font-mono text-lg text-ink-3 tabular-nums sm:inline">
              {entry.wishesGranted} {entry.wishesGranted === 1 ? "torcida realizada" : "torcidas realizadas"}
            </span>
            <span className="font-mono text-3xl leading-none tabular-nums">
              {entry.correct}
              <span className="text-xl text-ink-3">/{entry.possible}</span>
            </span>
          </li>
        );
      })}
    </ol>
  );
}
