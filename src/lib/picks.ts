import type { Pick } from "./types";

export type PickStatus = "empty" | "partial" | "done" | "skipped";

export const EMPTY_PICK: Pick = { prediction: null, wish: null, skipped: false };

export function pickStatus(pick: Pick | undefined): PickStatus {
  if (!pick) return "empty";
  if (pick.skipped) return "skipped";
  if (pick.prediction && pick.wish) return "done";
  if (pick.prediction || pick.wish) return "partial";
  return "empty";
}

export function isUnfinished(pick: Pick | undefined) {
  const status = pickStatus(pick);
  return status === "empty" || status === "partial";
}

export function countStatuses(categories: { id: string }[], picks: Record<string, Pick>) {
  const counts: Record<PickStatus, number> = { done: 0, partial: 0, skipped: 0, empty: 0 };
  for (const category of categories) counts[pickStatus(picks[category.id])] += 1;
  return counts;
}
