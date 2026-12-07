import { ChevronLeftIcon, ChevronRightIcon, SkipIcon } from "@/components/icons";
import { Keycap } from "@/components/keycap";
import { primaryButton, quietButton } from "@/components/ui";

export type SaveStatus = { kind: "idle" | "saving" | "saved" } | { kind: "error"; message: string };

interface BallotNavProps {
  status: SaveStatus;
  votingOpen: boolean;
  isFirst: boolean;
  skipped: boolean;
  nextLabel: string;
  onPrevious: () => void;
  onToggleSkip: () => void;
  onNext: () => void;
}

export function BallotNav({ status, votingOpen, isFirst, skipped, nextLabel, onPrevious, onToggleSkip, onNext }: BallotNavProps) {
  return (
    <nav
      aria-label="Navegação entre categorias"
      className="fixed right-(--bezel) bottom-(--bezel) left-(--bezel) z-40 border-t border-line bg-screen"
    >
      <div className="mx-auto flex max-w-6xl flex-col gap-2 px-6 pt-3 pb-[max(12px,env(safe-area-inset-bottom))]">
        <SaveIndicator status={status} votingOpen={votingOpen} />
        <div className="grid grid-cols-3 items-center gap-2">
          <button
            type="button"
            onClick={onPrevious}
            disabled={isFirst}
            className={`${quietButton} h-12 justify-self-start disabled:invisible`}
          >
            <ChevronLeftIcon className="text-sm" /> Anterior <Keycap>←</Keycap>
          </button>
          <button
            type="button"
            onClick={onToggleSkip}
            disabled={!votingOpen}
            className={`${quietButton} h-12 justify-self-center disabled:invisible`}
          >
            <SkipIcon className="text-sm" /> {skipped ? "Desfazer pulo" : "Pular"}
          </button>
          <div className="flex items-center gap-3 justify-self-end">
            <Keycap>→</Keycap>
            <button type="button" onClick={onNext} className={primaryButton}>
              {nextLabel} <ChevronRightIcon className="text-sm" />
            </button>
          </div>
        </div>
      </div>
    </nav>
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
