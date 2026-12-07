import { pickStatus, type PickStatus } from "@/lib/picks";
import type { Category, Pick } from "@/lib/types";

const statusStyle: Record<PickStatus, string> = {
  empty: "bg-raised",
  partial: "bg-yolk-deep",
  done: "bg-yolk",
  skipped: "bg-ink-3/40",
};

const statusLabel: Record<PickStatus, string> = {
  empty: "sem voto",
  partial: "incompleta",
  done: "completa",
  skipped: "pulada",
};

interface ProgressTrackProps {
  categories: Category[];
  picks: Record<string, Pick>;
  current: number;
  onSelect: (index: number) => void;
}

export function ProgressTrack({ categories, picks, current, onSelect }: ProgressTrackProps) {
  return (
    <div className="flex items-center gap-4">
      <span className="font-mono text-2xl leading-none text-ink-2 tabular-nums">
        {String(current + 1).padStart(2, "0")}/{categories.length}
      </span>
      <ol className="flex flex-1 gap-1" aria-label="Progresso do voto">
        {categories.map((category, index) => {
          const status = pickStatus(picks[category.id]);
          return (
            <li key={category.id} className="flex-1">
              <button
                type="button"
                onClick={() => onSelect(index)}
                aria-current={index === current ? "step" : undefined}
                aria-label={`${category.namePt}: ${statusLabel[status]}`}
                title={category.namePt}
                className="flex h-6 w-full items-center"
              >
                <span
                  className={`block h-3 w-full transition-colors duration-150 ease-out ${statusStyle[status]} ${
                    index === current ? "outline-2 outline-offset-1 outline-ink" : ""
                  }`}
                />
              </button>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
