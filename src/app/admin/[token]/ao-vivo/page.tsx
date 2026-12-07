import type { Metadata } from "next";
import { LiveMarking } from "@/components/live/live-marking";
import { requireAdmin } from "@/lib/auth";
import { categories } from "@/lib/catalog";
import { getAppState, listBallots } from "@/lib/store";

export const metadata: Metadata = { title: "Ao vivo" };

export default async function LivePage({ params }: PageProps<"/admin/[token]/ao-vivo">) {
  const { token } = await params;
  requireAdmin(token);

  const [state, ballots] = await Promise.all([getAppState(), listBallots()]);

  return (
    <LiveMarking
      token={token}
      categories={categories}
      ballots={ballots}
      initialWinners={state.winners}
      votingOpen={state.votingOpen}
    />
  );
}
