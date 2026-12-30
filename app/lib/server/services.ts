import { isAbsolute } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import { WalletSessions } from "./auth.js";
import { Profiles } from "./profiles.js";
import { MetadataStore } from "./metadata-store.js";

type Services = { db: DatabaseSync; sessions: WalletSessions; profiles: Profiles; metadata: MetadataStore; origin: string };
const state = globalThis as typeof globalThis & { twoSeatsServices?: Services };

export function services(): Services {
  if (state.twoSeatsServices) return state.twoSeatsServices;
  const path = process.env.TWOSEATS_DB_PATH;
  const origin = process.env.TWOSEATS_ORIGIN;
  const contract = process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID;
  if (!path || !isAbsolute(path) || !origin || !contract) throw new Error("Server storage is not configured.");
  const db = new DatabaseSync(path);
  db.exec(`PRAGMA journal_mode = WAL; PRAGMA busy_timeout = 5000;
    CREATE TABLE IF NOT EXISTS request_limits (key TEXT NOT NULL, time INTEGER NOT NULL) STRICT;
    CREATE INDEX IF NOT EXISTS request_limits_time ON request_limits(time);
    CREATE TABLE IF NOT EXISTS deployment_config (id INTEGER PRIMARY KEY CHECK(id=1), contract TEXT NOT NULL, origin TEXT NOT NULL) STRICT;`);
  const sessions = new WalletSessions(db, origin);
  db.prepare("INSERT OR IGNORE INTO deployment_config VALUES (1, ?, ?)").run(contract, origin);
  const binding = db.prepare("SELECT contract, origin FROM deployment_config WHERE id = 1").get() as {contract:string;origin:string};
  if (binding.contract !== contract || binding.origin !== origin) {
    db.close();
    throw new Error("Database deployment binding does not match the configured contract and origin.");
  }
  state.twoSeatsServices = { db, sessions, profiles: new Profiles(db, sessions, contract), metadata: new MetadataStore(db), origin };
  return state.twoSeatsServices;
}

export function assertOrigin(request: Request, origin: string) {
  if (request.headers.get("origin") !== origin) throw new Error("Invalid request origin.");
}

export async function jsonBody(request: Request) {
  if (!request.headers.get("content-type")?.toLowerCase().startsWith("application/json")) throw new Error("Expected JSON.");
  if (!request.body) throw new Error("Expected JSON.");
  const reader = request.body.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  for (;;) {
    const {done, value} = await reader.read();
    if (done) break;
    size += value.length;
    if (size > 8192) {
      await reader.cancel();
      throw new Error("Request is too large.");
    }
    chunks.push(value);
  }
  const data: unknown = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  if (!data || typeof data !== "object" || Array.isArray(data)) throw new Error("Invalid request.");
  return data as Record<string, unknown>;
}

export function limit(db: DatabaseSync, key: string, max: number) {
  const now = Math.floor(Date.now() / 1000);
  const id = createHash("sha256").update(key).digest("hex");
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare("DELETE FROM request_limits WHERE time <= ?").run(now - 60);
    const row = db.prepare("SELECT COUNT(*) AS count FROM request_limits WHERE key = ?").get(id) as {count: number};
    if (row.count >= max) throw new Error("Too many requests. Try again later.");
    db.prepare("INSERT INTO request_limits VALUES (?, ?)").run(id, now);
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
