import type { Insight } from "@/lib/stats";

export function InsightList({ insights }: { insights: Insight[] }) {
  if (insights.length === 0) {
    return <p className="text-ink-2">As curiosidades aparecem quando o grupo começar a votar</p>;
  }
  return (
    <ul className="grid gap-x-12 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
      {insights.map((insight) => (
        <li key={insight.id} className="flex flex-col gap-2 border-t border-line pt-4">
          <h3 className="text-ink-2">{insight.title}</h3>
          {insight.figure && <p className="font-mono text-5xl leading-none tabular-nums">{insight.figure}</p>}
          {insight.lines.map((line) => (
            <p key={line} className="leading-6">
              {line}
            </p>
          ))}
        </li>
      ))}
    </ul>
  );
}
