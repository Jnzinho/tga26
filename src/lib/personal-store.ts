import type { Sql, TransactionSql } from "postgres";
import { db } from "./db";
import { titleKey } from "./personal";
import type { PersonalGame, PersonalGameWithVoters, PersonalPick } from "./types";

type Tx = TransactionSql<Record<string, never>>;

interface GameRow {
  id: string;
  title: string;
  developer: string;
  has_image: boolean;
  updated_at: Date;
}

const gameColumns = (sql: Sql | Tx) =>
  sql`g.id, g.title, g.developer, g.image is not null as has_image, g.updated_at`;

function toGame(row: GameRow): PersonalGame {
  return {
    id: row.id,
    title: row.title,
    developer: row.developer,
    imageVersion: row.has_image ? row.updated_at.getTime() : null,
  };
}

async function deleteIfOrphan(tx: Tx, gameId: string | null) {
  if (!gameId) return;
  await tx`
    delete from personal_games g
    where g.id = ${gameId} and not exists (select 1 from personal_picks p where p.game_id = g.id)
  `;
}

async function previousGame(tx: Tx, deviceId: string) {
  const [row] = await tx<{ game_id: string | null }[]>`select game_id from personal_picks where device_id = ${deviceId}`;
  return row?.game_id ?? null;
}

export async function getPersonalPick(deviceId: string): Promise<PersonalPick> {
  const sql = await db();
  const [row] = await sql<(GameRow & { skipped: boolean; game_id: string | null })[]>`
    select p.skipped, p.game_id, ${gameColumns(sql)}
    from personal_picks p left join personal_games g on g.id = p.game_id
    where p.device_id = ${deviceId}
  `;
  if (!row) return { skipped: false, game: null };
  return { skipped: row.skipped, game: row.game_id ? toGame(row) : null };
}

interface PersonalSubmission {
  title: string;
  developer: string;
  image: Buffer | null;
}

export async function savePersonalPick(deviceId: string, { title, developer, image }: PersonalSubmission) {
  const sql = await db();
  const key = titleKey(title);
  await sql.begin(async (tx) => {
    const previous = await previousGame(tx, deviceId);
    const [existing] = await tx<{ game_id: string; has_image: boolean; others: number }[]>`
      select k.game_id, g.image is not null as has_image,
        (select count(*)::int from personal_picks p where p.game_id = k.game_id and p.device_id <> ${deviceId}) as others
      from personal_game_keys k join personal_games g on g.id = k.game_id
      where k.key = ${key}
    `;

    let gameId: string;
    if (existing) {
      gameId = existing.game_id;
      const ownsGame = existing.others === 0;
      if (image && (ownsGame || !existing.has_image)) {
        await tx`update personal_games set image = ${image}, updated_at = now() where id = ${gameId}`;
      }
      if (ownsGame) {
        await tx`update personal_games set title = ${title}, developer = ${developer}, updated_at = now() where id = ${gameId}`;
      } else if (developer) {
        await tx`update personal_games set developer = ${developer} where id = ${gameId} and developer = ''`;
      }
    } else {
      const [created] = await tx<{ id: string }[]>`
        insert into personal_games (title, developer, image) values (${title}, ${developer}, ${image}) returning id
      `;
      gameId = created.id;
      await tx`insert into personal_game_keys (key, game_id) values (${key}, ${gameId})`;
    }

    await tx`
      insert into personal_picks (device_id, game_id, skipped) values (${deviceId}, ${gameId}, false)
      on conflict (device_id) do update set game_id = excluded.game_id, skipped = false, updated_at = now()
    `;
    if (previous !== gameId) await deleteIfOrphan(tx, previous);
  });
  return getPersonalPick(deviceId);
}

export async function setPersonalSkipped(deviceId: string, skipped: boolean) {
  const sql = await db();
  await sql.begin(async (tx) => {
    const previous = await previousGame(tx, deviceId);
    if (skipped) {
      await tx`
        insert into personal_picks (device_id, game_id, skipped) values (${deviceId}, null, true)
        on conflict (device_id) do update set game_id = null, skipped = true, updated_at = now()
      `;
    } else {
      await tx`delete from personal_picks where device_id = ${deviceId}`;
    }
    await deleteIfOrphan(tx, previous);
  });
}

export async function listPersonalGames(): Promise<PersonalGameWithVoters[]> {
  const sql = await db();
  const rows = await sql<(GameRow & { voters: string[] })[]>`
    select ${gameColumns(sql)}, array_agg(b.nickname order by b.nickname) as voters
    from personal_games g
    join personal_picks p on p.game_id = g.id
    join ballots b on b.device_id = p.device_id
    group by g.id
    order by count(*) desc, g.title
  `;
  return rows.map((row) => ({ ...toGame(row), voters: row.voters }));
}

export async function getPersonalGameImage(gameId: string) {
  const sql = await db();
  const [row] = await sql<{ image: Buffer | null }[]>`select image from personal_games where id = ${gameId}`;
  return row?.image ?? null;
}

interface MergeChoice {
  title: string;
  developer: string;
  imageFrom: string | null;
}

export async function mergePersonalGames(targetId: string, sourceIds: string[], choice: MergeChoice) {
  const sql = await db();
  const sources = sourceIds.filter((id) => id !== targetId);
  await sql.begin(async (tx) => {
    if (choice.imageFrom && choice.imageFrom !== targetId) {
      await tx`update personal_games set image = (select image from personal_games where id = ${choice.imageFrom}) where id = ${targetId}`;
    }
    await tx`
      update personal_games set title = ${choice.title}, developer = ${choice.developer}, updated_at = now()
      where id = ${targetId}
    `;
    if (sources.length > 0) {
      await tx`update personal_picks set game_id = ${targetId} where game_id in ${tx(sources)}`;
      await tx`update personal_game_keys set game_id = ${targetId} where game_id in ${tx(sources)}`;
      await tx`delete from personal_games where id in ${tx(sources)}`;
    }
    await tx`
      insert into personal_game_keys (key, game_id) values (${titleKey(choice.title)}, ${targetId})
      on conflict (key) do update set game_id = excluded.game_id
    `;
  });
}

export async function personalGamesExist(gameIds: string[]) {
  const sql = await db();
  const [row] = await sql<{ count: number }[]>`select count(*)::int as count from personal_games where id in ${sql(gameIds)}`;
  return row.count === gameIds.length;
}
