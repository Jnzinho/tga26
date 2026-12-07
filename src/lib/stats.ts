import type { Ballot, Category, Nominee, Pick } from "./types";

export const GOTY_ID = "game-of-the-year";

export interface Tally {
  nominee: Nominee;
  count: number;
  voters: string[];
}

export interface CategoryResult {
  category: Category;
  predictions: Tally[];
  wishes: Tally[];
  skippedBy: string[];
  predictionCount: number;
  winner?: Nominee;
}

export interface ScoreEntry {
  nickname: string;
  correct: number;
  possible: number;
  wishesGranted: number;
}

export interface Insight {
  id: string;
  title: string;
  figure?: string;
  lines: string[];
}

export interface CommitteeEntry {
  nominee: Nominee;
  wishes: number;
  predictions: number;
  wishVoters: string[];
}

export interface CommitteeResult {
  category: Category;
  winners: CommitteeEntry[];
  totalWishes: number;
  tieBrokenByPredictions: boolean;
  officialWinner?: Nominee;
}

type PickField = "prediction" | "wish";

function activePick(ballot: Ballot, categoryId: string): Pick | undefined {
  const pick = ballot.picks[categoryId];
  return pick && !pick.skipped ? pick : undefined;
}

function tally(category: Category, ballots: Ballot[], field: PickField): Tally[] {
  const tallies = category.nominees.map((nominee) => ({ nominee, count: 0, voters: [] as string[] }));
  const byId = new Map(tallies.map((entry) => [entry.nominee.id, entry]));
  for (const ballot of ballots) {
    const nomineeId = activePick(ballot, category.id)?.[field];
    const entry = nomineeId ? byId.get(nomineeId) : undefined;
    if (!entry) continue;
    entry.count += 1;
    entry.voters.push(ballot.nickname);
  }
  return tallies.sort((a, b) => b.count - a.count);
}

export function categoryResults(
  categories: Category[],
  ballots: Ballot[],
  winners: Record<string, string>,
): CategoryResult[] {
  return categories.map((category) => {
    const predictions = tally(category, ballots, "prediction");
    return {
      category,
      predictions,
      wishes: tally(category, ballots, "wish"),
      skippedBy: ballots.filter((ballot) => ballot.picks[category.id]?.skipped).map((ballot) => ballot.nickname),
      predictionCount: predictions.reduce((sum, entry) => sum + entry.count, 0),
      winner: category.nominees.find((nominee) => nominee.id === winners[category.id]),
    };
  });
}

function countFor(tallies: Tally[], nomineeId: string) {
  return tallies.find((entry) => entry.nominee.id === nomineeId);
}

function leaderIds(result: CategoryResult) {
  const top = result.predictions[0]?.count ?? 0;
  if (top === 0) return new Set<string>();
  return new Set(result.predictions.filter((entry) => entry.count === top).map((entry) => entry.nominee.id));
}

function topShare(result: CategoryResult) {
  return result.predictionCount === 0 ? 0 : (result.predictions[0]?.count ?? 0) / result.predictionCount;
}

export function leaderboard(categories: Category[], ballots: Ballot[], winners: Record<string, string>): ScoreEntry[] {
  const decided = categories.filter((category) => winners[category.id]);
  return ballots
    .map((ballot) => {
      const entry: ScoreEntry = { nickname: ballot.nickname, correct: 0, possible: 0, wishesGranted: 0 };
      for (const category of decided) {
        const pick = activePick(ballot, category.id);
        if (!pick) continue;
        const winnerId = winners[category.id];
        if (pick.prediction) {
          entry.possible += 1;
          if (pick.prediction === winnerId) entry.correct += 1;
        }
        if (pick.wish === winnerId) entry.wishesGranted += 1;
      }
      return entry;
    })
    .sort(
      (a, b) =>
        b.correct - a.correct ||
        a.possible - b.possible ||
        b.wishesGranted - a.wishesGranted ||
        a.nickname.localeCompare(b.nickname),
    );
}

export function ranks(entries: ScoreEntry[]): number[] {
  return entries.map((entry, index) => {
    const firstTied = entries.findIndex(
      (other) => other.correct === entry.correct && other.possible === entry.possible,
    );
    return (firstTied === -1 ? index : firstTied) + 1;
  });
}

export function committeeAwards(
  categories: Category[],
  ballots: Ballot[],
  winners: Record<string, string>,
): CommitteeResult[] {
  const ordered = [
    ...categories.filter((category) => category.id !== GOTY_ID),
    ...categories.filter((category) => category.id === GOTY_ID),
  ];
  return categoryResults(ordered, ballots, winners).flatMap((result) => {
    const entries: CommitteeEntry[] = result.category.nominees
      .map((nominee) => {
        const wish = countFor(result.wishes, nominee.id);
        return {
          nominee,
          wishes: wish?.count ?? 0,
          predictions: countFor(result.predictions, nominee.id)?.count ?? 0,
          wishVoters: wish?.voters ?? [],
        };
      })
      .sort((a, b) => b.wishes - a.wishes || b.predictions - a.predictions);
    const top = entries[0];
    if (!top || top.wishes === 0) return [];
    return [
      {
        category: result.category,
        winners: entries.filter((entry) => entry.wishes === top.wishes && entry.predictions === top.predictions),
        totalWishes: entries.reduce((sum, entry) => sum + entry.wishes, 0),
        tieBrokenByPredictions: entries.some(
          (entry) => entry.wishes === top.wishes && entry.predictions < top.predictions,
        ),
        officialWinner: result.winner,
      },
    ];
  });
}

export interface CategoryOutcome {
  hits: string[];
  misses: { nickname: string; prediction: Nominee }[];
  skipped: string[];
  blank: string[];
  wishesGranted: string[];
}

export function categoryOutcome(category: Category, ballots: Ballot[], winnerId: string): CategoryOutcome {
  const outcome: CategoryOutcome = { hits: [], misses: [], skipped: [], blank: [], wishesGranted: [] };
  for (const ballot of ballots) {
    const pick = ballot.picks[category.id];
    if (pick?.skipped) {
      outcome.skipped.push(ballot.nickname);
      continue;
    }
    if (pick?.wish === winnerId) outcome.wishesGranted.push(ballot.nickname);
    const prediction = category.nominees.find((nominee) => nominee.id === pick?.prediction);
    if (!prediction) outcome.blank.push(ballot.nickname);
    else if (prediction.id === winnerId) outcome.hits.push(ballot.nickname);
    else outcome.misses.push({ nickname: ballot.nickname, prediction });
  }
  return outcome;
}

export function formatNames(names: string[]) {
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} e ${names.at(-1)}`;
}

function plural(count: number, one: string, many: string) {
  return `${count} ${count === 1 ? one : many}`;
}

function percent(part: number, total: number) {
  return `${Math.round((part / total) * 100)}%`;
}

function maxBy<T>(items: T[], score: (item: T) => number): T | undefined {
  let best: T | undefined;
  let bestScore = -Infinity;
  for (const item of items) {
    const value = score(item);
    if (value > bestScore) {
      best = item;
      bestScore = value;
    }
  }
  return best;
}

function minBy<T>(items: T[], score: (item: T) => number) {
  return maxBy(items, (item) => -score(item));
}

function heartVsHead(results: CategoryResult[], ballots: Ballot[]): Insight | null {
  const perCategory = results.map((result) => {
    let both = 0;
    let differ = 0;
    for (const ballot of ballots) {
      const pick = activePick(ballot, result.category.id);
      if (!pick?.prediction || !pick.wish) continue;
      both += 1;
      if (pick.prediction !== pick.wish) differ += 1;
    }
    return { result, both, differ };
  });
  const both = perCategory.reduce((sum, entry) => sum + entry.both, 0);
  if (both === 0) return null;
  const differ = perCategory.reduce((sum, entry) => sum + entry.differ, 0);
  const worst = maxBy(
    perCategory.filter((entry) => entry.both >= 2 && entry.differ > 0),
    (entry) => entry.differ / entry.both,
  );
  return {
    id: "heart-vs-head",
    title: "Coração x razão",
    figure: percent(differ, both),
    lines: [
      "dos palpites foram diferentes da torcida de quem votou",
      ...(worst ? [`Onde mais aconteceu: ${worst.result.category.namePt}, ${worst.differ} de ${worst.both}`] : []),
    ],
  };
}

function consensusAndSplit(results: CategoryResult[]): Insight[] {
  const eligible = results.filter((result) => result.predictionCount >= 2);
  const consensus = maxBy(eligible, topShare);
  if (!consensus) return [];
  const leader = consensus.predictions[0];
  const insights: Insight[] = [
    {
      id: "consensus",
      title: "Mais unânime",
      figure: `${leader.count}/${consensus.predictionCount}`,
      lines: [`acham que ${leader.nominee.title} leva ${consensus.category.namePt}`],
    },
  ];
  const split = minBy(
    eligible.filter((result) => result !== consensus && result.predictionCount >= 3),
    topShare,
  );
  if (split && topShare(split) < topShare(consensus)) {
    const spread = split.predictions.filter((entry) => entry.count > 0).length;
    insights.push({
      id: "split",
      title: "Mais rachada",
      figure: `${spread} indicados`,
      lines: [
        `dividem os palpites de ${split.category.namePt}, e o mais votado tem só ${split.predictions[0].count} de ${split.predictionCount}`,
      ],
    });
  }
  return insights;
}

function mostSkipped(results: CategoryResult[]): Insight | null {
  const skipped = maxBy(results, (result) => result.skippedBy.length);
  if (!skipped || skipped.skippedBy.length === 0) return null;
  return {
    id: "most-skipped",
    title: "Mais pulada",
    figure: String(skipped.skippedBy.length),
    lines: [`${skipped.skippedBy.length === 1 ? "pessoa pulou" : "pessoas pularam"} ${skipped.category.namePt}`],
  };
}

function nomineeBalances(results: CategoryResult[]) {
  return results.flatMap((result) =>
    result.predictions.map((prediction) => ({
      result,
      nominee: prediction.nominee,
      predictions: prediction.count,
      wishes: countFor(result.wishes, prediction.nominee.id)?.count ?? 0,
    })),
  );
}

function fewOrNone(count: number, one: string, many: string, none: string) {
  return count === 0 ? none : `só ${plural(count, one, many)}`;
}

function heartsWithoutHope(results: CategoryResult[]): Insight[] {
  const balances = nomineeBalances(results);
  const insights: Insight[] = [];
  const darling = maxBy(
    balances.filter((entry) => entry.wishes >= 2 && entry.wishes > entry.predictions),
    (entry) => entry.wishes - entry.predictions,
  );
  if (darling) {
    insights.push({
      id: "darling",
      title: "Todo mundo quer, ninguém crava",
      figure: plural(darling.wishes, "torcida", "torcidas"),
      lines: [
        `pra ${darling.nominee.title} em ${darling.result.category.namePt}, mas ${fewOrNone(darling.predictions, "palpite", "palpites", "nenhum palpite")}`,
      ],
    });
  }
  const feared = maxBy(
    balances.filter((entry) => entry.predictions >= 2 && entry.predictions > entry.wishes),
    (entry) => entry.predictions - entry.wishes,
  );
  if (feared) {
    insights.push({
      id: "feared",
      title: "Vai levar, mas ninguém torce",
      figure: plural(feared.predictions, "palpite", "palpites"),
      lines: [
        `pra ${feared.nominee.title} levar ${feared.result.category.namePt}, mas ${fewOrNone(feared.wishes, "torcida", "torcidas", "nenhuma torcida")}`,
      ],
    });
  }
  return insights;
}

function mostMentionedGame(results: CategoryResult[]): Insight | null {
  const games = new Map<string, { title: string; mentions: number; categories: Set<string> }>();
  for (const result of results) {
    for (const entry of [...result.predictions, ...result.wishes]) {
      const key = entry.nominee.gameKey;
      if (!key || entry.count === 0) continue;
      const game = games.get(key) ?? { title: entry.nominee.title, mentions: 0, categories: new Set<string>() };
      if (result.category.kind === "game") game.title = entry.nominee.title;
      game.mentions += entry.count;
      game.categories.add(result.category.id);
      games.set(key, game);
    }
  }
  const top = maxBy([...games.values()], (game) => game.mentions);
  if (!top) return null;
  return {
    id: "most-mentioned",
    title: "Jogo mais citado",
    figure: plural(top.mentions, "voto", "votos"),
    lines: [`pra ${top.title}, somando palpites e torcidas em ${plural(top.categories.size, "categoria", "categorias")}`],
  };
}

function lonelyVoices(results: CategoryResult[]): Insight | null {
  const lines = results
    .filter((result) => result.predictionCount >= 3 && (result.predictions[0]?.count ?? 0) >= 2)
    .flatMap((result) =>
      result.predictions
        .filter((entry) => entry.count === 1)
        .map((entry) => ({ result, voter: entry.voters[0], nominee: entry.nominee })),
    )
    .sort((a, b) => topShare(b.result) - topShare(a.result))
    .slice(0, 3)
    .map((line) => `Só ${line.voter} acha que ${line.nominee.title} leva ${line.result.category.namePt}`);
  if (lines.length === 0) return null;
  return { id: "lonely", title: "Voto solitário", lines };
}

function pairAgreement(ballots: Ballot[], categories: Category[]) {
  const pairs: { a: string; b: string; same: number; common: number }[] = [];
  for (let i = 0; i < ballots.length; i++) {
    for (let j = i + 1; j < ballots.length; j++) {
      let same = 0;
      let common = 0;
      for (const category of categories) {
        const a = activePick(ballots[i], category.id)?.prediction;
        const b = activePick(ballots[j], category.id)?.prediction;
        if (!a || !b) continue;
        common += 1;
        if (a === b) same += 1;
      }
      if (common >= 3) pairs.push({ a: ballots[i].nickname, b: ballots[j].nickname, same, common });
    }
  }
  return pairs;
}

function soulmates(ballots: Ballot[], categories: Category[]): Insight[] {
  const pairs = pairAgreement(ballots, categories);
  const closest = maxBy(pairs, (pair) => pair.same / pair.common);
  if (!closest) return [];
  const insights: Insight[] = [
    {
      id: "soulmates",
      title: "Almas gêmeas",
      figure: `${closest.same}/${closest.common}`,
      lines: [`palpites iguais entre ${closest.a} e ${closest.b}, a dupla que mais concorda`],
    },
  ];
  const farthest = minBy(pairs, (pair) => pair.same / pair.common);
  if (farthest && farthest !== closest && farthest.same / farthest.common < closest.same / closest.common) {
    insights.push({
      id: "opposites",
      title: "Água e óleo",
      figure: `${farthest.same}/${farthest.common}`,
      lines: [`palpites iguais entre ${farthest.a} e ${farthest.b}, a dupla que menos concorda`],
    });
  }
  return insights;
}

function contrarians(results: CategoryResult[], ballots: Ballot[]): Insight[] {
  const contested = results.filter((result) => result.predictionCount >= 3);
  const rates = ballots
    .map((ballot) => {
      let total = 0;
      let against = 0;
      for (const result of contested) {
        const prediction = activePick(ballot, result.category.id)?.prediction;
        if (!prediction) continue;
        total += 1;
        if (!leaderIds(result).has(prediction)) against += 1;
      }
      return { nickname: ballot.nickname, total, against };
    })
    .filter((rate) => rate.total >= 3);
  const rebel = maxBy(rates, (rate) => rate.against / rate.total);
  if (!rebel || rebel.against === 0) return [];
  const insights: Insight[] = [
    {
      id: "rebel",
      title: "Do contra",
      figure: percent(rebel.against, rebel.total),
      lines: [`dos palpites de ${rebel.nickname} foram contra o mais votado do grupo`],
    },
  ];
  const follower = minBy(rates, (rate) => rate.against / rate.total);
  if (follower && follower !== rebel) {
    insights.push({
      id: "follower",
      title: "Vai com a maioria",
      figure: percent(follower.total - follower.against, follower.total),
      lines: [`dos palpites de ${follower.nickname} foram iguais ao mais votado do grupo`],
    });
  }
  return insights;
}

function optimists(ballots: Ballot[], categories: Category[]): Insight[] {
  const rates = ballots
    .map((ballot) => {
      let both = 0;
      let same = 0;
      for (const category of categories) {
        const pick = activePick(ballot, category.id);
        if (!pick?.prediction || !pick.wish) continue;
        both += 1;
        if (pick.prediction === pick.wish) same += 1;
      }
      return { nickname: ballot.nickname, both, same };
    })
    .filter((rate) => rate.both >= 3);
  const optimist = maxBy(rates, (rate) => rate.same / rate.both);
  if (!optimist) return [];
  const insights: Insight[] = [
    {
      id: "optimist",
      title: "Coração na frente",
      figure: percent(optimist.same, optimist.both),
      lines: [`dos palpites de ${optimist.nickname} foram iguais à própria torcida, o maior índice do grupo`],
    },
  ];
  const realist = minBy(rates, (rate) => rate.same / rate.both);
  if (realist && realist !== optimist && realist.same / realist.both < optimist.same / optimist.both) {
    insights.push({
      id: "realist",
      title: "Pé no chão",
      figure: percent(realist.same, realist.both),
      lines: [`dos palpites de ${realist.nickname} foram iguais à própria torcida, o menor índice do grupo`],
    });
  }
  return insights;
}

function timing(ballots: Ballot[]): Insight | null {
  if (ballots.length < 2) return null;
  const first = minBy(ballots, (ballot) => ballot.createdAt.getTime());
  const last = maxBy(ballots, (ballot) => ballot.updatedAt.getTime());
  if (!first || !last) return null;
  return {
    id: "timing",
    title: "Ordem de chegada",
    lines: [`Primeiro voto: ${first.nickname}`, `Última alteração: ${last.nickname}`],
  };
}

function afterTheShow(results: CategoryResult[], ballots: Ballot[], categories: Category[], winners: Record<string, string>): Insight[] {
  const decided = results.filter((result) => result.winner && result.predictionCount > 0);
  if (decided.length === 0) return [];
  const insights: Insight[] = [];

  const groupHits = decided.filter((result) => leaderIds(result).has(result.winner!.id)).length;
  insights.push({
    id: "group-score",
    title: "Palpite do grupo",
    figure: `${groupHits}/${decided.length}`,
    lines: ["categorias decididas em que o palpite mais votado do grupo acertou"],
  });

  const hitsFor = (result: CategoryResult) => countFor(result.predictions, result.winner!.id)?.voters ?? [];

  const upset = minBy(decided, (result) => hitsFor(result).length / result.predictionCount);
  if (upset) {
    const hits = hitsFor(upset);
    insights.push({
      id: "upset",
      title: "Zebra",
      figure: `${hits.length}/${upset.predictionCount}`,
      lines: [`acertaram ${upset.category.namePt}, que ficou com ${upset.winner!.title}`],
    });
  }

  const solos = decided
    .filter((result) => result !== upset && hitsFor(result).length === 1 && result.predictionCount >= 3)
    .slice(0, 3)
    .map((result) => `Só ${hitsFor(result)[0]} acertou ${result.winner!.title} em ${result.category.namePt}`);
  if (solos.length > 0) insights.push({ id: "solo", title: "Só um acertou", lines: solos });

  const goty = decided.find((result) => result.category.id === GOTY_ID);
  if (goty) {
    const hits = hitsFor(goty);
    insights.push({
      id: "goty",
      title: "Acertaram o Jogo do Ano",
      figure: String(hits.length),
      lines: [hits.length === 0 ? "Ninguém" : formatNames(hits)],
    });
  }

  const happiest = maxBy(leaderboard(categories, ballots, winners), (entry) => entry.wishesGranted);
  if (happiest && happiest.wishesGranted > 0) {
    insights.push({
      id: "wishes",
      title: "Torcida realizada",
      figure: String(happiest.wishesGranted),
      lines: [
        `${happiest.wishesGranted === 1 ? "torcida" : "torcidas"} de ${happiest.nickname} ${happiest.wishesGranted === 1 ? "virou" : "viraram"} prêmio, mais que qualquer um`,
      ],
    });
  }
  return insights;
}

export function insights(categories: Category[], ballots: Ballot[], winners: Record<string, string>): Insight[] {
  const results = categoryResults(categories, ballots, winners);
  return [
    ...afterTheShow(results, ballots, categories, winners),
    heartVsHead(results, ballots),
    ...consensusAndSplit(results),
    ...heartsWithoutHope(results),
    mostMentionedGame(results),
    lonelyVoices(results),
    ...soulmates(ballots, categories),
    ...contrarians(results, ballots),
    ...optimists(ballots, categories),
    mostSkipped(results),
    timing(ballots),
  ].filter((insight): insight is Insight => insight !== null);
}
