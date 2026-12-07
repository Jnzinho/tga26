"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import type { FormState } from "@/app/actions";
import { assertAdmin, grantAdminAccess, revokeAdminAccess } from "@/lib/auth";
import { findCategory, findNominee } from "@/lib/catalog";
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
