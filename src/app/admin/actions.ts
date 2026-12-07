"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/app/actions";
import { assertAdmin, grantAdminAccess, revokeAdminAccess } from "@/lib/auth";
import { findCategory, findNominee } from "@/lib/catalog";
import { isUuid } from "@/lib/ids";
import { PERSONAL_DEVELOPER_MAX, PERSONAL_TITLE_MAX, titleKey } from "@/lib/personal";
import { mergePersonalGames, personalGamesExist } from "@/lib/personal-store";
import { deleteBallot, setResultsReleased, setVotingOpen, setWinner } from "@/lib/store";

export async function adminLoginAction(_state: FormState, formData: FormData): Promise<FormState> {
  const password = String(formData.get("password") ?? "");
  if (!(await grantAdminAccess(password))) return { error: "Senha de admin errada" };
  redirect("/admin");
}

export async function adminLogoutAction() {
  await revokeAdminAccess();
  redirect("/admin");
}

export async function setVotingOpenAction(open: boolean) {
  await assertAdmin();
  await setVotingOpen(open);
  refresh();
}

export async function setResultsReleasedAction(released: boolean) {
  await assertAdmin();
  if (released) await setVotingOpen(false);
  await setResultsReleased(released);
  refresh();
}

async function saveWinner(categoryId: string, nomineeId: string | null) {
  await assertAdmin();
  if (!findCategory(categoryId) || (nomineeId && !findNominee(categoryId, nomineeId))) return false;
  await setWinner(categoryId, nomineeId);
  return true;
}

export async function setWinnerAction(categoryId: string, nomineeId: string | null) {
  if (await saveWinner(categoryId, nomineeId)) refresh();
}

export async function markWinnerLiveAction(categoryId: string, nomineeId: string | null) {
  return saveWinner(categoryId, nomineeId);
}

export async function deleteBallotAction(deviceId: string) {
  await assertAdmin();
  await deleteBallot(deviceId);
  refresh();
}

export interface PersonalGameChoice {
  title: string;
  developer: string;
  imageFrom: string | null;
}

export async function savePersonalGamesAction(gameIds: string[], choice: PersonalGameChoice) {
  await assertAdmin();
  const ids = [...new Set(gameIds)].filter(isUuid);
  const title = choice.title.trim().replace(/\s+/g, " ");
  const developer = choice.developer.trim().replace(/\s+/g, " ");
  if (ids.length === 0 || !(await personalGamesExist(ids))) return { error: "Algum desses jogos não existe mais. Recarregue a página" };
  if (!titleKey(title) || title.length > PERSONAL_TITLE_MAX) return { error: "Escreva um nome de até 80 caracteres" };
  if (developer.length > PERSONAL_DEVELOPER_MAX) return { error: "Use no máximo 60 caracteres na desenvolvedora" };
  if (choice.imageFrom && !ids.includes(choice.imageFrom)) return { error: "Escolha a imagem de um dos jogos selecionados" };

  await mergePersonalGames(ids[0], ids, { title, developer, imageFrom: choice.imageFrom });
  refresh();
  return {};
}
