import { isAbsolute } from "node:path";
import { openDatabase, type Database } from "./database.js";
import { createHash } from "node:crypto";
import { WalletSessions } from "./auth.js";
import { Profiles } from "./profiles.js";
import { MetadataStore } from "./metadata-store.js";

type Services = { db: Database; sessions: WalletSessions; profiles: Profiles; metadata: MetadataStore; origin: string };
const state = globalThis as typeof globalThis & { twoSeatsServices?: Promise<Services> };

export function services() {
  return state.twoSeatsServices ??= initialize().catch(error => {
    delete state.twoSeatsServices;
    throw error;
  });
}

async function initialize(): Promise<Services> {
  const url = process.env.TWOSEATS_DATABASE_URL;
  const path = process.env.TWOSEATS_DB_PATH;
  const bindingOrigin = process.env.TWOSEATS_ORIGIN;
  // A verified custom domain replaces the sign-in origin, never the database identity.
  const site = process.env.TWOSEATS_SITE_ORIGIN;
  if (site && (!site.startsWith("https://") || new URL(site).origin !== site)) throw new Error("Invalid site origin.");
  const origin = site || bindingOrigin;
  const contract = process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID;
  if (!bindingOrigin || !origin || !contract || (url && path) || (!url && (!path || !isAbsolute(path)))) {
    throw new Error("Server storage is not configured.");
  }
  const db = await openDatabase(url ? {url} : {path:path!});
  try {
    const sessions = new WalletSessions(db, origin);
    await db.run("INSERT INTO deployment_config VALUES (1, ?, ?) ON CONFLICT DO NOTHING", contract, bindingOrigin);
    const binding = await db.get("SELECT contract, origin FROM deployment_config WHERE id = 1") as {contract:string;origin:string};
    if (binding.contract !== contract || binding.origin !== bindingOrigin) {
      throw new Error("Database deployment binding does not match the configured contract and origin.");
    }
    return { db, sessions, profiles: new Profiles(db, sessions, contract), metadata: new MetadataStore(db), origin };
  } catch (error) {
    await db.close();
    throw error;
  }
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

export async function limit(db: Database, key: string, max: number) {
  const now = Math.floor(Date.now() / 1000);
  const id = createHash("sha256").update(key).digest("hex");
  await db.transaction(async tx => {
    await tx.run("DELETE FROM request_limits WHERE time <= ?", now - 60);
    const row = await tx.get("SELECT CAST(COUNT(*) AS INTEGER) AS count FROM request_limits WHERE key = ?", id) as {count: number};
    if (row.count >= max) throw new Error("Too many requests. Try again later.");
    await tx.run("INSERT INTO request_limits VALUES (?, ?)", id, now);
  });
}
