"use client";

import { useState, useTransition } from "react";
import { savePersonalGamesAction } from "@/app/admin/actions";
import { Cover } from "@/components/cover";
import { CheckIcon } from "@/components/icons";
import { field, primaryButton, secondaryButton } from "@/components/ui";
import { PERSONAL_DEVELOPER_MAX, PERSONAL_TITLE_MAX, personalAsNominee } from "@/lib/personal";
import { formatNames } from "@/lib/stats";
import type { PersonalGameWithVoters } from "@/lib/types";

interface Draft {
  title: string;
  developer: string;
  imageFrom: string | null;
}

function draftFor(selected: PersonalGameWithVoters[]): Draft {
  const [first] = selected;
  return {
    title: first?.title ?? "",
    developer: selected.find((game) => game.developer)?.developer ?? "",
    imageFrom: selected.find((game) => game.imageVersion !== null)?.id ?? null,
  };
}

function uniqueValues(values: string[]) {
  return [...new Set(values.filter(Boolean))];
}

export function PersonalGamesManager({ games }: { games: PersonalGameWithVoters[] }) {
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [draft, setDraft] = useState<Draft>(draftFor([]));
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const selected = games
    .filter((game) => selectedIds.includes(game.id))
    .sort((a, b) => b.voters.length - a.voters.length);

  function select(nextIds: string[]) {
    setSelectedIds(nextIds);
    setDraft(draftFor(games.filter((game) => nextIds.includes(game.id)).sort((a, b) => b.voters.length - a.voters.length)));
    setError(null);
  }

  const toggle = (gameId: string) =>
    select(selectedIds.includes(gameId) ? selectedIds.filter((id) => id !== gameId) : [...selectedIds, gameId]);

  function save() {
    startTransition(async () => {
      const result = await savePersonalGamesAction(
        selected.map((game) => game.id),
        draft,
      );
      if (result.error) {
        setError(result.error);
        return;
      }
      select([]);
    });
  }

  if (games.length === 0) {
    return <p className="text-ink-2">Ninguém escolheu o próprio jogo do ano ainda</p>;
  }

  const chip = (value: string, active: boolean, onClick: () => void) => (
    <button
      key={value}
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`border px-3 py-1 transition-colors duration-150 ease-out ${
        active ? "border-ink bg-ink text-screen" : "border-line text-ink-2 hover:bg-raised hover:text-ink"
      }`}
    >
      {value}
    </button>
  );

  return (
    <div className="flex flex-col gap-10">
      {selected.length > 0 && (
        <section aria-label="Editar jogos selecionados" className="flex flex-col gap-5 border border-line bg-surface p-6">
          <h2 className="text-2xl font-medium">
            {selected.length === 1 ? "Corrigir jogo" : `Juntar ${selected.length} jogos em um`}
          </h2>
          <fieldset disabled={pending} className="grid gap-6 lg:grid-cols-2">
            <div className="flex flex-col gap-5">
              <label className="flex flex-col gap-2">
                <span className="text-ink-2">Nome</span>
                <input
                  value={draft.title}
                  maxLength={PERSONAL_TITLE_MAX}
                  onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                  className={field}
                />
              </label>
              {selected.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {uniqueValues(selected.map((game) => game.title)).map((title) =>
                    chip(title, draft.title === title, () => setDraft({ ...draft, title })),
                  )}
                </div>
              )}
              <label className="flex flex-col gap-2">
                <span className="text-ink-2">Desenvolvedora</span>
                <input
                  value={draft.developer}
                  maxLength={PERSONAL_DEVELOPER_MAX}
                  onChange={(event) => setDraft({ ...draft, developer: event.target.value })}
                  className={field}
                />
              </label>
              {selected.length > 1 && (
                <div className="flex flex-wrap gap-2">
                  {uniqueValues(selected.map((game) => game.developer)).map((developer) =>
                    chip(developer, draft.developer === developer, () => setDraft({ ...draft, developer })),
                  )}
                </div>
              )}
            </div>
            {selected.some((game) => game.imageVersion !== null) && (
              <div className="flex flex-col gap-2">
                <span className="text-ink-2">Imagem</span>
                <div className="flex flex-wrap gap-3">
                  {selected
                    .filter((game) => game.imageVersion !== null)
                    .map((game) => (
                      <button
                        key={game.id}
                        type="button"
                        onClick={() => setDraft({ ...draft, imageFrom: game.id })}
                        aria-pressed={draft.imageFrom === game.id}
                        aria-label={`Usar a imagem de ${game.title}`}
                        className={`aspect-[2/3] w-20 bg-screen outline-offset-2 transition-[outline-color] duration-150 ease-out ${
                          draft.imageFrom === game.id ? "outline-3 outline-yolk" : "outline-2 outline-transparent hover:outline-ink-3"
                        }`}
                      >
                        <Cover nominee={personalAsNominee(game)} />
                      </button>
                    ))}
                </div>
              </div>
            )}
          </fieldset>
          {error && (
            <p role="alert" className="font-mono text-xl leading-6 text-alert">
              {error}
            </p>
          )}
          <div className="flex flex-wrap gap-3">
            <button type="button" onClick={save} disabled={pending} className={primaryButton}>
              {pending ? "Salvando" : selected.length === 1 ? "Salvar" : `Juntar ${selected.length} jogos`}
            </button>
            <button type="button" onClick={() => select([])} disabled={pending} className={secondaryButton}>
              Limpar seleção
            </button>
          </div>
        </section>
      )}

      <ul className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-4 lg:grid-cols-6">
        {games.map((game) => {
          const isSelected = selectedIds.includes(game.id);
          return (
            <li key={game.id}>
              <button
                type="button"
                onClick={() => toggle(game.id)}
                aria-pressed={isSelected}
                className="group flex w-full flex-col gap-2 text-left"
              >
                <span
                  className={`relative block aspect-[2/3] w-full bg-surface outline-offset-2 transition-[outline-color] duration-150 ease-out ${
                    isSelected ? "outline-3 outline-yolk" : "outline-2 outline-transparent group-hover:outline-ink-3"
                  }`}
                >
                  <Cover nominee={personalAsNominee(game)} />
                  {isSelected && (
                    <span className="absolute top-0 left-0 grid size-8 place-items-center bg-yolk text-sm text-screen">
                      <CheckIcon />
                    </span>
                  )}
                </span>
                <span className="leading-5 font-medium">{game.title}</span>
                {game.developer && <span className="font-mono text-lg leading-4 text-ink-3">{game.developer}</span>}
                <span className="font-mono text-lg leading-5 text-ink-2">{formatNames(game.voters)}</span>
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
