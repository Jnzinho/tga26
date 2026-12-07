"use server";

import { redirect } from "next/navigation";
import { getDeviceId, getOrCreateDeviceId, grantVoterAccess, hasVoterAccess } from "@/lib/auth";
import { findCategory, findNominee } from "@/lib/catalog";
import { getAppState, getBallot, isNicknameTaken, savePick, upsertBallot } from "@/lib/store";
import { downloadImage, ImageError, toPsxCover, uploadedBytes } from "@/lib/game-image";
import { PERSONAL_DEVELOPER_MAX, PERSONAL_TITLE_MAX, titleKey } from "@/lib/personal";
import { savePersonalPick, setPersonalSkipped } from "@/lib/personal-store";
import type { PersonalPick, Pick } from "@/lib/types";

export interface FormState {
  error?: string;
}

export async function enterAction(_state: FormState, formData: FormData): Promise<FormState> {
  const password = String(formData.get("password") ?? "");
  if (!(await grantVoterAccess(password))) {
    return { error: "Senha errada. Confira com quem te mandou o link." };
  }
  redirect("/");
}

const NICKNAME_MAX = 24;

export async function createBallotAction(_state: FormState, formData: FormData): Promise<FormState> {
  if (!(await hasVoterAccess())) redirect("/entrar");

  const nickname = String(formData.get("nickname") ?? "").trim().replace(/\s+/g, " ");
  if (!nickname) return { error: "Escolha um apelido pra aparecer no ranking." };
  if (nickname.length > NICKNAME_MAX) return { error: `Use no máximo ${NICKNAME_MAX} caracteres.` };

  const state = await getAppState();
  if (!state.votingOpen) return { error: "A votação já foi encerrada." };

  const deviceId = await getOrCreateDeviceId();
  if (await isNicknameTaken(nickname, deviceId)) {
    return {
      error: "Esse apelido já está em uso. Se você já votou em outro aparelho, fale com quem organiza o bolão.",
    };
  }
  await upsertBallot(deviceId, nickname);
  redirect("/");
}

export type SaveResult = { ok: true } | { ok: false; error: string };

function belongsTo(categoryId: string, nomineeId: string | null) {
  return nomineeId === null || Boolean(findNominee(categoryId, nomineeId));
}

async function editableDevice(): Promise<{ deviceId: string } | { error: string }> {
  if (!(await hasVoterAccess())) return { error: "Sua sessão expirou. Recarregue a página." };
  const deviceId = await getDeviceId();
  const ballot = deviceId ? await getBallot(deviceId) : null;
  if (!deviceId || !ballot) return { error: "Não encontramos seu voto. Recarregue a página." };
  const state = await getAppState();
  if (!state.votingOpen) return { error: "A votação foi encerrada. Seu voto não pode mais mudar." };
  return { deviceId };
}

export async function savePickAction(categoryId: string, pick: Pick): Promise<SaveResult> {
  const device = await editableDevice();
  if ("error" in device) return { ok: false, error: device.error };

  if (!findCategory(categoryId) || !belongsTo(categoryId, pick.prediction) || !belongsTo(categoryId, pick.wish)) {
    return { ok: false, error: "Indicado inválido para essa categoria." };
  }

  const normalized: Pick = pick.skipped
    ? { prediction: null, wish: null, skipped: true }
    : { prediction: pick.prediction, wish: pick.wish, skipped: false };
  await savePick(device.deviceId, categoryId, normalized);
  return { ok: true };
}

export interface PersonalFormState {
  error?: string;
  saved?: PersonalPick;
}

async function submittedImage(formData: FormData) {
  const file = formData.get("imageFile");
  if (file instanceof File && file.size > 0) return toPsxCover(await uploadedBytes(file));
  const url = String(formData.get("imageUrl") ?? "").trim();
  if (url) return toPsxCover(await downloadImage(url));
  return null;
}

export async function savePersonalGameAction(_state: PersonalFormState, formData: FormData): Promise<PersonalFormState> {
  const device = await editableDevice();
  if ("error" in device) return { error: device.error };

  const title = String(formData.get("title") ?? "").trim().replace(/\s+/g, " ");
  const developer = String(formData.get("developer") ?? "").trim().replace(/\s+/g, " ");
  if (!titleKey(title)) return { error: "Escreva o nome do jogo" };
  if (title.length > PERSONAL_TITLE_MAX) return { error: `Use no máximo ${PERSONAL_TITLE_MAX} caracteres no nome` };
  if (developer.length > PERSONAL_DEVELOPER_MAX) {
    return { error: `Use no máximo ${PERSONAL_DEVELOPER_MAX} caracteres na desenvolvedora` };
  }

  let image: Buffer | null;
  try {
    image = await submittedImage(formData);
  } catch (error) {
    if (error instanceof ImageError) return { error: error.message };
    throw error;
  }

  return { saved: await savePersonalPick(device.deviceId, { title, developer, image }) };
}

export async function setPersonalSkippedAction(skipped: boolean): Promise<SaveResult> {
  const device = await editableDevice();
  if ("error" in device) return { ok: false, error: device.error };
  await setPersonalSkipped(device.deviceId, skipped);
  return { ok: true };
}
