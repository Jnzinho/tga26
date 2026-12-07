import type { Metadata } from "next";
import { LiveMarking } from "@/components/live/live-marking";
import { requireAdminPage } from "@/lib/auth";
import { categories } from "@/lib/catalog";
import { getAppState, listBallots } from "@/lib/store";

export const metadata: Metadata = { title: "Ao vivo" };

export default async function LivePage() {
  await requireAdminPage();

  const [state, ballots] = await Promise.all([getAppState(), listBallots()]);

  return (
    <LiveMarking
      categories={categories}
      ballots={ballots}
      initialWinners={state.winners}
      votingOpen={state.votingOpen}
    />
  );
}
