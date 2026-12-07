import type { Nominee, PersonalGame, PersonalPick } from "./types";

export const PERSONAL_TITLE_MAX = 80;
export const PERSONAL_DEVELOPER_MAX = 60;

export function titleKey(title: string) {
  return title
    .normalize("NFD")
    .replace(/\p{Diacritic}/gu, "")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, "");
}

export function personalImageUrl(game: PersonalGame) {
  return game.imageVersion === null ? undefined : `/api/meu-jogo/${game.id}?v=${game.imageVersion}`;
}

export function personalAsNominee(game: PersonalGame): Nominee {
  return {
    id: game.id,
    title: game.title,
    subtitle: game.developer || undefined,
    image: personalImageUrl(game),
  };
}

export function isPersonalAnswered(pick: PersonalPick) {
  return pick.skipped || pick.game !== null;
}
