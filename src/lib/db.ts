import postgres from "postgres";

type Sql = ReturnType<typeof postgres>;

const globalForDb = globalThis as unknown as { sql?: Sql; schema?: Promise<void> };

const LOCAL_HOSTS = new Set(["localhost", "127.0.0.1", "::1"]);

function connect(): Sql {
  const raw = process.env.DATABASE_URL ?? process.env.POSTGRES_URL;
  if (!raw) throw new Error("Defina DATABASE_URL (ou POSTGRES_URL) com a string de conexão do Postgres.");
  // The Vercel/Supabase URL carries query params (sslmode, supa=...) that postgres.js
  // would forward to the server as startup parameters, which the pooler rejects.
  const url = new URL(raw);
  url.search = "";
  return postgres(url.toString(), {
    ssl: LOCAL_HOSTS.has(url.hostname) ? false : "require",
    // Required by Supabase's transaction pooler, which can't keep prepared statements.
    prepare: false,
    max: 5,
    idle_timeout: 20,
  });
}

async function migrate(sql: Sql) {
  await sql.unsafe(`
    create table if not exists ballots (
      device_id uuid primary key,
      nickname text not null,
      created_at timestamptz not null default now(),
      updated_at timestamptz not null default now()
    );
    create unique index if not exists ballots_nickname_key on ballots (lower(nickname));

    create table if not exists picks (
      device_id uuid not null references ballots (device_id) on delete cascade,
      category_id text not null,
      prediction text,
      wish text,
      skipped boolean not null default false,
      updated_at timestamptz not null default now(),
      primary key (device_id, category_id)
    );

    create table if not exists app_state (
      id int primary key default 1 check (id = 1),
      voting_open boolean not null default true,
      results_released boolean not null default false,
      winners jsonb not null default '{}'::jsonb
    );
    insert into app_state (id) values (1) on conflict do nothing;

    -- The app talks to Postgres directly as the table owner; RLS without policies
    -- keeps Supabase's public REST API from exposing these tables.
    alter table ballots enable row level security;
    alter table picks enable row level security;
    alter table app_state enable row level security;
  `);
}

export async function db(): Promise<Sql> {
  globalForDb.sql ??= connect();
  const sql = globalForDb.sql;
  globalForDb.schema ??= migrate(sql).catch((error) => {
    globalForDb.schema = undefined;
    throw error;
  });
  await globalForDb.schema;
  return sql;
}
