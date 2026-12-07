import { Cover } from "@/components/cover";
import { HeartIcon, TrophyIcon } from "@/components/icons";
import { primaryButton } from "@/components/ui";
import { personalAsNominee } from "@/lib/personal";
import { countStatuses, isUnfinished } from "@/lib/picks";
import type { Category, Nominee, PersonalPick, Pick } from "@/lib/types";
import { PERSONAL_LABEL } from "./personal-step";

interface BallotSummaryProps {
  categories: Category[];
  picks: Record<string, Pick>;
  personal: PersonalPick;
  votingOpen: boolean;
  ceremonyLabel: string;
  onEdit: (index: number) => void;
}

export function BallotSummary({ categories, picks, personal, votingOpen, ceremonyLabel, onEdit }: BallotSummaryProps) {
  const counts = countStatuses(categories, picks);
  const missing = counts.empty + counts.partial;
  const stats = [
    { label: "Completas", value: counts.done },
    { label: "Incompletas", value: counts.partial },
    { label: "Puladas", value: counts.skipped },
    { label: "Sem voto", value: counts.empty },
  ];

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-12 px-6 pt-8 pb-16">
      <div className="flex flex-col gap-4">
        <h1 className="text-4xl leading-tight font-medium sm:text-5xl">Meu voto</h1>
        <p className="max-w-prose text-lg leading-7 text-ink-2">
          {votingOpen
            ? "Tudo que você marcou já está salvo e dá pra mudar até a votação fechar."
            : "Votação encerrada. O resultado aparece aqui quando a organização liberar."}
        </p>
        <p className="font-mono text-xl leading-6 text-ink-3">{ceremonyLabel}</p>
        {votingOpen && missing > 0 && (
          <button
            type="button"
            onClick={() => onEdit(categories.findIndex((category) => isUnfinished(picks[category.id])))}
            className={`${primaryButton} mt-2 self-start`}
          >
            Continuar votando
          </button>
        )}
      </div>

      <dl className="grid grid-cols-2 gap-6 sm:grid-cols-4">
        {stats.map(({ label, value }) => (
          <div key={label} className="flex flex-col gap-1 border-t border-line pt-3">
            <dt className="text-ink-2">{label}</dt>
            <dd className="font-mono text-5xl leading-none tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>

      <ul className="flex flex-col border-t border-line">
        {categories.map((category, index) => {
          const pick = picks[category.id];
          const find = (id: string | null | undefined) => category.nominees.find((nominee) => nominee.id === id);
          return (
            <li key={category.id} className="border-b border-line">
              <button
                type="button"
                onClick={() => onEdit(index)}
                disabled={!votingOpen}
                className="grid w-full gap-3 py-4 text-left transition-colors duration-150 ease-out enabled:hover:bg-surface sm:grid-cols-[1.2fr_1fr_1fr] sm:items-center sm:gap-6 sm:px-3"
              >
                <span className="font-medium">{category.namePt}</span>
                {pick?.skipped ? (
                  <span className="font-mono text-xl text-ink-3 sm:col-span-2">Pulada</span>
                ) : (
                  <>
                    <PickChip nominee={find(pick?.prediction)} kind="prediction" />
                    <PickChip nominee={find(pick?.wish)} kind="wish" />
                  </>
                )}
              </button>
            </li>
          );
        })}
        <li className="border-b border-line">
          <button
            type="button"
            onClick={() => onEdit(categories.length)}
            disabled={!votingOpen}
            className="grid w-full gap-3 py-4 text-left transition-colors duration-150 ease-out enabled:hover:bg-surface sm:grid-cols-[1.2fr_1fr_1fr] sm:items-center sm:gap-6 sm:px-3"
          >
            <span className="font-medium">{PERSONAL_LABEL}</span>
            {personal.skipped ? (
              <span className="font-mono text-xl text-ink-3 sm:col-span-2">Pulada</span>
            ) : (
              <span className="flex items-center gap-3 sm:col-span-2">
                <span className="h-12 w-8 shrink-0 bg-surface">
                  {personal.game && <Cover nominee={personalAsNominee(personal.game)} className="text-sm" />}
                </span>
                <span className={personal.game ? "truncate" : "text-ink-3"}>{personal.game?.title ?? "Não escolhido"}</span>
              </span>
            )}
          </button>
        </li>
      </ul>
    </main>
  );
}

function PickChip({ nominee, kind }: { nominee: Nominee | undefined; kind: "prediction" | "wish" }) {
  const Icon = kind === "prediction" ? TrophyIcon : HeartIcon;

  return (
    <span className="flex items-center gap-3">
      <span className="h-12 w-8 shrink-0 bg-surface">{nominee && <Cover nominee={nominee} className="text-sm" />}</span>
      <span className="flex min-w-0 flex-col gap-1">
        <span className={`flex items-center gap-2 font-mono text-lg leading-4 ${kind === "prediction" ? "text-yolk" : "text-ink-2"}`}>
          <Icon className="text-xs" /> {kind === "prediction" ? "Palpite" : "Torcida"}
        </span>
        <span className={nominee ? "truncate" : "text-ink-3"}>{nominee?.title ?? "Não marcado"}</span>
      </span>
    </span>
  );
}
