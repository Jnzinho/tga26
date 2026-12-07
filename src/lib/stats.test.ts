import { describe, expect, it } from "vitest";
import { categoryOutcome, categoryResults, committeeAwards, formatNames, GOTY_ID, insights, leaderboard } from "./stats";
import type { Ballot, Category, Pick } from "./types";

const goty: Category = {
  id: GOTY_ID,
  name: "Game of the Year",
  namePt: "Jogo do Ano",
  description: "",
  kind: "game",
  nominees: [
    { id: "alpha", title: "Alpha", gameKey: "alpha" },
    { id: "beta", title: "Beta", gameKey: "beta" },
    { id: "gamma", title: "Gamma", gameKey: "gamma" },
  ],
};

const rpg: Category = {
  id: "best-rpg",
  name: "Best RPG",
  namePt: "Melhor RPG",
  description: "",
  kind: "game",
  nominees: [
    { id: "alpha-rpg", title: "Alpha", gameKey: "alpha" },
    { id: "delta", title: "Delta", gameKey: "delta" },
  ],
};

const score: Category = {
  id: "best-score",
  name: "Best Score and Music",
  namePt: "Melhor Trilha",
  description: "",
  kind: "game",
  nominees: [
    { id: "alpha-score", title: "Alpha", gameKey: "alpha" },
    { id: "beta-score", title: "Beta", gameKey: "beta" },
  ],
};

const categories = [goty, rpg, score];

function pick(prediction: string | null, wish: string | null = prediction): Pick {
  return { prediction, wish, skipped: false };
}

const skip: Pick = { prediction: null, wish: null, skipped: true };

function ballot(nickname: string, minute: number, picks: Record<string, Pick>): Ballot {
  return {
    deviceId: nickname,
    nickname,
    createdAt: new Date(2026, 11, 7, 10, minute),
    updatedAt: new Date(2026, 11, 7, 12, minute),
    picks,
  };
}

const ballots = [
  ballot("Ana", 1, { [GOTY_ID]: pick("alpha"), "best-rpg": pick("alpha-rpg"), "best-score": pick("alpha-score") }),
  ballot("Bia", 2, { [GOTY_ID]: pick("alpha", "beta"), "best-rpg": pick("alpha-rpg", "delta"), "best-score": pick("beta-score") }),
  ballot("Caio", 3, { [GOTY_ID]: pick("gamma"), "best-rpg": pick("delta"), "best-score": skip }),
  ballot("Duda", 4, { [GOTY_ID]: pick("alpha", "gamma"), "best-rpg": pick("alpha-rpg", "delta"), "best-score": pick("alpha-score") }),
];

describe("categoryResults", () => {
  it("tallies predictions and wishes, ignoring skipped picks", () => {
    const [gotyResult, , scoreResult] = categoryResults(categories, ballots, {});
    expect(gotyResult.predictions.map((entry) => [entry.nominee.id, entry.count])).toEqual([
      ["alpha", 3],
      ["gamma", 1],
      ["beta", 0],
    ]);
    expect(gotyResult.predictions[0].voters).toEqual(["Ana", "Bia", "Duda"]);
    expect(gotyResult.wishes.find((entry) => entry.nominee.id === "beta")?.count).toBe(1);
    expect(scoreResult.skippedBy).toEqual(["Caio"]);
    expect(scoreResult.predictionCount).toBe(3);
  });

  it("attaches the winner when the admin has set one", () => {
    const [gotyResult] = categoryResults(categories, ballots, { [GOTY_ID]: "gamma" });
    expect(gotyResult.winner?.title).toBe("Gamma");
  });
});

describe("leaderboard", () => {
  it("ranks by correct predictions, only counting decided categories", () => {
    const board = leaderboard(categories, ballots, { [GOTY_ID]: "gamma", "best-rpg": "delta" });
    expect(board[0]).toEqual({ nickname: "Caio", correct: 2, possible: 2, wishesGranted: 2 });
    expect(board.find((entry) => entry.nickname === "Bia")).toEqual({
      nickname: "Bia",
      correct: 0,
      possible: 2,
      wishesGranted: 1,
    });
  });
});

describe("insights", () => {
  const byId = (winners: Record<string, string>) =>
    Object.fromEntries(insights(categories, ballots, winners).map((insight) => [insight.id, insight]));

  it("describes consensus, contrarians and the most mentioned game before the show", () => {
    const result = byId({});
    expect(result["consensus"]).toMatchObject({ figure: "3/4", lines: ["acham que Alpha leva Jogo do Ano"] });
    expect(result["rebel"]).toMatchObject({ figure: "33%", lines: ["dos palpites de Bia foram contra o mais votado do grupo"] });
    expect(result["follower"]).toMatchObject({ figure: "100%", lines: ["dos palpites de Ana foram iguais ao mais votado do grupo"] });
    expect(result["most-mentioned"].lines[0]).toContain("Alpha");
    expect(result["most-skipped"]).toMatchObject({ figure: "1", lines: ["pessoa pulou Melhor Trilha"] });
    expect(result["timing"].lines).toEqual(["Primeiro voto: Ana", "Última alteração: Duda"]);
    expect(result["group-score"]).toBeUndefined();
  });

  it("adds after-show insights once winners are set", () => {
    const result = byId({ [GOTY_ID]: "gamma" });
    expect(result["group-score"].figure).toBe("0/1");
    expect(result["goty"]).toMatchObject({ figure: "1", lines: ["Caio"] });
    expect(result["upset"]).toMatchObject({ figure: "1/4", lines: ["acertaram Jogo do Ano, que ficou com Gamma"] });
  });

  it("returns nothing when nobody has voted", () => {
    expect(insights(categories, [], {})).toEqual([]);
  });
});

describe("committeeAwards", () => {
  it("crowns the most wished nominee and plays Game of the Year last", () => {
    const awards = committeeAwards(categories, ballots, {});
    expect(awards.map((award) => award.category.id)).toEqual(["best-rpg", "best-score", GOTY_ID]);
    const rpg = awards[0];
    expect(rpg.winners.map((entry) => entry.nominee.id)).toEqual(["delta"]);
    expect(rpg.winners[0]).toMatchObject({ wishes: 3, wishVoters: ["Bia", "Caio", "Duda"] });
    expect(rpg.totalWishes).toBe(4);
  });

  it("breaks a wish tie with predictions", () => {
    const tied = [
      ballot("Ana", 1, { [GOTY_ID]: pick("alpha", "alpha") }),
      ballot("Bia", 2, { [GOTY_ID]: pick("alpha", "beta") }),
    ];
    const [award] = committeeAwards(categories, tied, { [GOTY_ID]: "beta" });
    expect(award.winners.map((entry) => entry.nominee.id)).toEqual(["alpha"]);
    expect(award.tieBrokenByPredictions).toBe(true);
    expect(award.officialWinner?.id).toBe("beta");
  });

  it("shares the award when wishes and predictions both tie", () => {
    const tied = [
      ballot("Ana", 1, { "best-rpg": pick("alpha-rpg", "alpha-rpg") }),
      ballot("Bia", 2, { "best-rpg": pick("delta", "delta") }),
    ];
    const [award] = committeeAwards([rpg], tied, {});
    expect(award.winners.map((entry) => entry.nominee.id).sort()).toEqual(["alpha-rpg", "delta"]);
  });

  it("skips categories nobody rooted for", () => {
    expect(committeeAwards(categories, [], {})).toEqual([]);
  });
});

describe("categoryOutcome", () => {
  it("splits the group into hits, misses, skips and granted wishes", () => {
    const outcome = categoryOutcome(score, ballots, "beta-score");
    expect(outcome.hits).toEqual(["Bia"]);
    expect(outcome.misses.map((miss) => [miss.nickname, miss.prediction.id])).toEqual([
      ["Ana", "alpha-score"],
      ["Duda", "alpha-score"],
    ]);
    expect(outcome.skipped).toEqual(["Caio"]);
    expect(outcome.blank).toEqual([]);
    expect(outcome.wishesGranted).toEqual(["Bia"]);
  });

  it("lists people with no prediction as blank", () => {
    const outcome = categoryOutcome(score, [ballot("Eva", 5, {})], "beta-score");
    expect(outcome.blank).toEqual(["Eva"]);
  });
});

describe("formatNames", () => {
  it("joins names in Portuguese", () => {
    expect(formatNames(["Ana"])).toBe("Ana");
    expect(formatNames(["Ana", "Bia", "Caio"])).toBe("Ana, Bia e Caio");
  });
});
