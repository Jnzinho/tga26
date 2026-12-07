"use server";

import { refresh } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { findCategory, findNominee } from "@/lib/catalog";
import { deleteBallot, setResultsReleased, setVotingOpen, setWinner } from "@/lib/store";

export async function setVotingOpenAction(token: string, open: boolean) {
  requireAdmin(token);
  await setVotingOpen(open);
  refresh();
}

export async function setResultsReleasedAction(token: string, released: boolean) {
  requireAdmin(token);
  if (released) await setVotingOpen(false);
  await setResultsReleased(released);
  refresh();
}

async function saveWinner(token: string, categoryId: string, nomineeId: string | null) {
  requireAdmin(token);
  if (!findCategory(categoryId) || (nomineeId && !findNominee(categoryId, nomineeId))) return false;
  await setWinner(categoryId, nomineeId);
  return true;
}

export async function setWinnerAction(token: string, categoryId: string, nomineeId: string | null) {
  if (await saveWinner(token, categoryId, nomineeId)) refresh();
}

export async function markWinnerLiveAction(token: string, categoryId: string, nomineeId: string | null) {
  return saveWinner(token, categoryId, nomineeId);
}

export async function deleteBallotAction(token: string, deviceId: string) {
  requireAdmin(token);
  await deleteBallot(deviceId);
  refresh();
}
