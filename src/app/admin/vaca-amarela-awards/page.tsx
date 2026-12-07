import type { Metadata } from "next";
import { Ceremony } from "@/components/awards/ceremony";
import { requireAdminPage } from "@/lib/auth";
import { categories } from "@/lib/catalog";
import { committeeAwards } from "@/lib/stats";
import { getAppState, listBallots } from "@/lib/store";

export const metadata: Metadata = { title: "Vaca Amarela Awards" };

export default async function AwardsPage() {
  await requireAdminPage();

  const [state, ballots] = await Promise.all([getAppState(), listBallots()]);

  return (
    <Ceremony
      awards={committeeAwards(categories, ballots, state.winners)}
      committeeSize={ballots.length}
    />
  );
}
