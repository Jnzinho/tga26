import type { Metadata } from "next";
import { Ceremony } from "@/components/awards/ceremony";
import { requireAdminPage } from "@/lib/auth";
import { categories } from "@/lib/catalog";
import { committeeAwards } from "@/lib/stats";
import { listPersonalGames } from "@/lib/personal-store";
import { getAppState, listBallots } from "@/lib/store";

export const metadata: Metadata = { title: "Vaca Amarela Awards" };

export default async function AwardsPage() {
  await requireAdminPage();

  const [state, ballots, personalGames] = await Promise.all([getAppState(), listBallots(), listPersonalGames()]);

  return (
    <Ceremony
      awards={committeeAwards(categories, ballots, state.winners)}
      committeeSize={ballots.length}
      personalGames={personalGames}
    />
  );
}
