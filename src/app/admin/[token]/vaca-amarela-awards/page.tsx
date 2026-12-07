import type { Metadata } from "next";
import { Ceremony } from "@/components/awards/ceremony";
import { requireAdmin } from "@/lib/auth";
import { categories } from "@/lib/catalog";
import { committeeAwards } from "@/lib/stats";
import { getAppState, listBallots } from "@/lib/store";

export const metadata: Metadata = { title: "Vaca Amarela Awards" };

export default async function AwardsPage({ params }: PageProps<"/admin/[token]/vaca-amarela-awards">) {
  const { token } = await params;
  requireAdmin(token);

  const [state, ballots] = await Promise.all([getAppState(), listBallots()]);

  return (
    <Ceremony
      awards={committeeAwards(categories, ballots, state.winners)}
      committeeSize={ballots.length}
      exitHref={`/admin/${token}`}
    />
  );
}
