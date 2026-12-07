import { Cover } from "@/components/cover";
import { HeartIcon, TrophyIcon } from "@/components/icons";
import type { Nominee } from "@/lib/types";

interface NomineeCardProps {
  nominee: Nominee;
  isPrediction: boolean;
  isWish: boolean;
  disabled: boolean;
  onPredict: () => void;
  onWish: () => void;
}

function credits(nominee: Nominee) {
  if (nominee.subtitle) return [nominee.subtitle];
  if (!nominee.developer) return nominee.publisher ? [nominee.publisher] : [];
  if (!nominee.publisher || nominee.publisher === nominee.developer) return [nominee.developer];
  return [nominee.developer, nominee.publisher];
}

const toggle =
  "flex h-10 items-center justify-center gap-2 border text-base transition-colors duration-150 ease-out disabled:cursor-not-allowed disabled:opacity-50";

export function NomineeCard({ nominee, isPrediction, isWish, disabled, onPredict, onWish }: NomineeCardProps) {
  const frame = isPrediction ? "outline-yolk" : isWish ? "outline-ink" : "outline-transparent";

  return (
    <li className="flex flex-col gap-3">
      <div className={`relative aspect-[2/3] bg-surface outline-3 outline-offset-2 ${frame}`}>
        <Cover nominee={nominee} />
        {(isPrediction || isWish) && (
          <div className="absolute top-0 left-0 flex">
            {isPrediction && (
              <span className="grid size-8 place-items-center bg-yolk text-sm text-screen">
                <TrophyIcon />
              </span>
            )}
            {isWish && (
              <span className="grid size-8 place-items-center bg-ink text-sm text-screen">
                <HeartIcon />
              </span>
            )}
          </div>
        )}
      </div>
      <div className="flex min-h-16 flex-col gap-1">
        <h3 className="leading-5 font-medium">{nominee.title}</h3>
        {credits(nominee).map((line) => (
          <p key={line} className="font-mono text-lg leading-4 text-ink-3">
            {line}
          </p>
        ))}
      </div>
      <div className="mt-auto grid grid-cols-2 gap-1">
        <button
          type="button"
          aria-pressed={isPrediction}
          aria-label={`Palpite: ${nominee.title} leva`}
          disabled={disabled}
          onClick={onPredict}
          className={`${toggle} ${
            isPrediction ? "border-yolk bg-yolk text-screen" : "border-line text-ink-2 hover:bg-raised hover:text-ink"
          }`}
        >
          <TrophyIcon className="text-xs" /> Palpite
        </button>
        <button
          type="button"
          aria-pressed={isWish}
          aria-label={`Torcida: ${nominee.title}`}
          disabled={disabled}
          onClick={onWish}
          className={`${toggle} ${
            isWish ? "border-ink bg-ink text-screen" : "border-line text-ink-2 hover:bg-raised hover:text-ink"
          }`}
        >
          <HeartIcon className="text-xs" /> Torcida
        </button>
      </div>
    </li>
  );
}
