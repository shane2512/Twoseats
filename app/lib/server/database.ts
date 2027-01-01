import { DatabaseSync } from "node:sqlite";
import { Pool, type PoolClient } from "pg";

type Param = string | number;
type Row = Record<string, unknown>;
type Query = (sql: string, ...args: Param[]) => Promise<Row[]>;

function sql(query: Query) {
  return {
    run: query,
    all: query,
    async get(statement: string, ...args: Param[]) {
      return (await query(statement, ...args))[0] as Row | undefined;
    },
  };
}
type Transaction = <T>(fn: (tx: ReturnType<typeof sql>) => Promise<T>) => Promise<T>;

function sqlite(path: string) {
  const db = new DatabaseSync(path);
  db.exec("PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;");
  const direct: Query = async (statement, ...args) => db.prepare(statement).all(...args);
  // A single SQLite connection must not interleave other requests with an open transaction.
  let tail = Promise.resolve();
  function enqueue<T>(work: () => Promise<T>) {
    const result = tail.then(work);
    tail = result.then(() => {}, () => {});
    return result;
  }
  const transaction: Transaction = fn => enqueue(async () => {
    db.exec("BEGIN IMMEDIATE");
    try {
      const value = await fn(sql(direct));
      db.exec("COMMIT");
      return value;
    } catch (error) {
      db.exec("ROLLBACK");
      throw error;
    }
  });
  return { ...sql((...args) => enqueue(() => direct(...args))), transaction, close: () => db.close() };
}

function postgres(connectionString: string) {
  const pool = new Pool({ connectionString, max: 5, connectionTimeoutMillis: 8000, statement_timeout: 10000 });
  pool.on("error", () => console.error("Idle database connection closed."));
  const query = (client: Pool | PoolClient): Query => async (statement, ...args) => {
    let i = 0;
    const result = await client.query(statement.replaceAll("?", () => "$" + ++i), args);
    return result.rows;
  };
  const transaction: Transaction = async fn => {
    const client = await pool.connect();
    let discard = false;
    try {
      await client.query("BEGIN");
      // Serialize short read-check-write operations (rate limits and one-time challenges).
      await client.query("SELECT pg_advisory_xact_lock(274611)");
      const value = await fn(sql(query(client)));
      await client.query("COMMIT");
      return value;
    } catch (error) {
      await client.query("ROLLBACK").catch(() => { discard = true; });
      throw error;
    } finally {
      client.release(discard);
    }
  };
  return { ...sql(query(pool)), transaction, close: () => pool.end() };
}

export async function openDatabase(config: {path: string} | {url: string}) {
  const local = "path" in config;
  const db = local ? sqlite(config.path) : postgres(config.url);
  try {
    await db.transaction(async tx => {
      for (const definition of [
        "request_limits (key TEXT NOT NULL, time INTEGER NOT NULL)",
        "deployment_config (id INTEGER PRIMARY KEY CHECK(id=1), contract TEXT NOT NULL, origin TEXT NOT NULL)",
        "wallet_challenges (nonce TEXT PRIMARY KEY, address TEXT NOT NULL, issued INTEGER NOT NULL, expires INTEGER NOT NULL)",
        "wallet_sessions (token_hash TEXT PRIMARY KEY, address TEXT NOT NULL, expires INTEGER NOT NULL)",
        "public_metadata (hash TEXT PRIMARY KEY, body TEXT NOT NULL)",
        `profiles (event_id TEXT NOT NULL, address TEXT NOT NULL, alias TEXT NOT NULL,
          interests TEXT NOT NULL, availability TEXT NOT NULL, opted_in INTEGER NOT NULL CHECK(opted_in IN (0, 1)),
          PRIMARY KEY(event_id, address))`,
        "activity (account TEXT, event TEXT, kind TEXT, item TEXT, ledger INTEGER, PRIMARY KEY(account,event,kind,item))",
        "activity_sync (id INTEGER PRIMARY KEY, through INTEGER)",
        "activity_progress (scope TEXT PRIMARY KEY, through INTEGER NOT NULL, head INTEGER NOT NULL, gaps TEXT NOT NULL, checked INTEGER NOT NULL)",
        "activity_keys (scope TEXT, account TEXT, event TEXT, kind TEXT, item TEXT, ledger INTEGER, PRIMARY KEY(scope,account,event,kind,item))",
      ]) {
        await tx.run("CREATE TABLE IF NOT EXISTS " + definition + (local ? " STRICT" : ""));
      }
      await tx.run("CREATE INDEX IF NOT EXISTS activity_members ON activity_keys(scope,event,kind,account)");
      await tx.run("CREATE INDEX IF NOT EXISTS opted_profiles ON profiles(event_id,opted_in,address)");
      await tx.run("CREATE INDEX IF NOT EXISTS request_limits_key ON request_limits(key,time)");
      await tx.run("CREATE INDEX IF NOT EXISTS challenge_expiry ON wallet_challenges(expires)");
      await tx.run("CREATE INDEX IF NOT EXISTS request_limits_time ON request_limits(time)");
    });
    return db;
  } catch (error) {
    await db.close();
    throw error;
  }
}
export type Database = Awaited<ReturnType<typeof openDatabase>>;
