import { redirect } from "next/navigation";
import { Masthead } from "@/components/masthead";
import { ResultsBody } from "@/components/results/results-body";
import { getDeviceId, requireVoterAccess } from "@/lib/auth";
import { categories } from "@/lib/catalog";
import { formatNames, leaderboard, ranks } from "@/lib/stats";
import { listPersonalGames } from "@/lib/personal-store";
import { getAppState, listBallots } from "@/lib/store";

export default async function ResultsPage() {
  await requireVoterAccess();
  const state = await getAppState();
  if (!state.resultsReleased) redirect("/");

  const [ballots, deviceId, personalGames] = await Promise.all([listBallots(), getDeviceId(), listPersonalGames()]);
  const me = ballots.find((ballot) => ballot.deviceId === deviceId)?.nickname;
  const board = leaderboard(categories, ballots, state.winners);
  const positions = ranks(board);
  const myIndex = me ? board.findIndex((entry) => entry.nickname === me) : -1;
  const champions = board.filter((entry, index) => positions[index] === 1 && entry.correct > 0);
  const headline =
    champions.length === 0
      ? "Resultado do bolão"
      : champions.length === 1
        ? `${champions[0].nickname} levou o bolão`
        : `Empate entre ${formatNames(champions.map((entry) => entry.nickname))}`;
  const mine = myIndex >= 0 ? board[myIndex] : undefined;

  return (
    <>
      <Masthead>{me && <span>{me}</span>}</Masthead>
      <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-16 px-6 pt-8 pb-20">
        <div className="flex flex-col gap-4">
          <p className="font-mono text-2xl leading-6 text-yolk">The Game Awards 2026</p>
          <h1 className="text-5xl leading-none font-medium sm:text-6xl">{headline}</h1>
          <p className="max-w-prose text-lg leading-7 text-ink-2">
            {mine
              ? `Você ficou em ${positions[myIndex]}º, com ${mine.correct} de ${mine.possible} palpites certos`
              : `${ballots.length} pessoas votaram`}
          </p>
        </div>
        <ResultsBody
          categories={categories}
          ballots={ballots}
          winners={state.winners}
          me={me}
          personalGames={personalGames}
        />
      </main>
    </>
  );
}
