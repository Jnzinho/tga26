import { db } from "./db";
import type { AppState, Ballot, Pick } from "./types";

interface BallotRow {
  device_id: string;
  nickname: string;
  created_at: Date;
  updated_at: Date;
}

interface PickRow {
  device_id: string;
  category_id: string;
  prediction: string | null;
  wish: string | null;
  skipped: boolean;
}

function toPick(row: PickRow): Pick {
  return { prediction: row.prediction, wish: row.wish, skipped: row.skipped };
}

function toBallot(row: BallotRow, picks: PickRow[]): Ballot {
  return {
    deviceId: row.device_id,
    nickname: row.nickname,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    picks: Object.fromEntries(picks.map((pick) => [pick.category_id, toPick(pick)])),
  };
}

export async function getAppState(): Promise<AppState> {
  const sql = await db();
  const [row] = await sql<{ voting_open: boolean; results_released: boolean; winners: Record<string, string> }[]>`
    select voting_open, results_released, winners from app_state where id = 1
  `;
  return { votingOpen: row.voting_open, resultsReleased: row.results_released, winners: row.winners };
}

export async function getBallot(deviceId: string): Promise<Ballot | null> {
  const sql = await db();
  const [row] = await sql<BallotRow[]>`select * from ballots where device_id = ${deviceId}`;
  if (!row) return null;
  const picks = await sql<PickRow[]>`select * from picks where device_id = ${deviceId}`;
  return toBallot(row, picks);
}

export async function listBallots(): Promise<Ballot[]> {
  const sql = await db();
  const [rows, picks] = await Promise.all([
    sql<BallotRow[]>`select * from ballots order by created_at`,
    sql<PickRow[]>`select * from picks`,
  ]);
  const picksByDevice = Map.groupBy(picks, (pick) => pick.device_id);
  return rows.map((row) => toBallot(row, picksByDevice.get(row.device_id) ?? []));
}

export async function isNicknameTaken(nickname: string, exceptDeviceId: string) {
  const sql = await db();
  const [row] = await sql`
    select 1 from ballots where lower(nickname) = lower(${nickname}) and device_id <> ${exceptDeviceId}
  `;
  return Boolean(row);
}

export async function upsertBallot(deviceId: string, nickname: string) {
  const sql = await db();
  await sql`
    insert into ballots (device_id, nickname) values (${deviceId}, ${nickname})
    on conflict (device_id) do update set nickname = excluded.nickname, updated_at = now()
  `;
}

export async function savePick(deviceId: string, categoryId: string, pick: Pick) {
  const sql = await db();
  await sql.begin(async (tx) => {
    await tx`
      insert into picks (device_id, category_id, prediction, wish, skipped)
      values (${deviceId}, ${categoryId}, ${pick.prediction}, ${pick.wish}, ${pick.skipped})
      on conflict (device_id, category_id) do update set
        prediction = excluded.prediction,
        wish = excluded.wish,
        skipped = excluded.skipped,
        updated_at = now()
    `;
    await tx`update ballots set updated_at = now() where device_id = ${deviceId}`;
  });
}

export async function deleteBallot(deviceId: string) {
  const sql = await db();
  await sql`delete from ballots where device_id = ${deviceId}`;
}

export async function setVotingOpen(open: boolean) {
  const sql = await db();
  await sql`update app_state set voting_open = ${open} where id = 1`;
}

export async function setResultsReleased(released: boolean) {
  const sql = await db();
  await sql`update app_state set results_released = ${released} where id = 1`;
}

export async function setWinner(categoryId: string, nomineeId: string | null) {
  const sql = await db();
  if (nomineeId) {
    await sql`update app_state set winners = winners || ${sql.json({ [categoryId]: nomineeId })} where id = 1`;
  } else {
    await sql`update app_state set winners = winners - ${categoryId} where id = 1`;
  }
}
