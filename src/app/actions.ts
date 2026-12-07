"use server";

import { redirect } from "next/navigation";
import { getDeviceId, getOrCreateDeviceId, grantVoterAccess, hasVoterAccess } from "@/lib/auth";
import { findCategory, findNominee } from "@/lib/catalog";
import { getAppState, getBallot, isNicknameTaken, savePick, upsertBallot } from "@/lib/store";
import type { Pick } from "@/lib/types";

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

export async function savePickAction(categoryId: string, pick: Pick): Promise<SaveResult> {
  if (!(await hasVoterAccess())) return { ok: false, error: "Sua sessão expirou. Recarregue a página." };

  const deviceId = await getDeviceId();
  const ballot = deviceId ? await getBallot(deviceId) : null;
  if (!deviceId || !ballot) return { ok: false, error: "Não encontramos seu voto. Recarregue a página." };

  const state = await getAppState();
  if (!state.votingOpen) return { ok: false, error: "A votação foi encerrada. Seu voto não pode mais mudar." };

  if (!findCategory(categoryId) || !belongsTo(categoryId, pick.prediction) || !belongsTo(categoryId, pick.wish)) {
    return { ok: false, error: "Indicado inválido para essa categoria." };
  }

  const normalized: Pick = pick.skipped
    ? { prediction: null, wish: null, skipped: true }
    : { prediction: pick.prediction, wish: pick.wish, skipped: false };
  await savePick(deviceId, categoryId, normalized);
  return { ok: true };
}
