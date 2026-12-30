import { DatabaseSync } from "node:sqlite";
import { StrKey } from "@stellar/stellar-sdk";
import { Api, Server } from "@stellar/stellar-sdk/rpc";
import { Client } from "../stellar/v2/client.js";
import { TESTNET_PASSPHRASE, TESTNET_RPC } from "../stellar/client.js";
import { WalletSessions } from "./auth.js";

type Input = { alias: unknown; interests: unknown; availability: unknown; optedIn: unknown };
type Profile = { address: string; alias: string; interests: string[]; availability: string };

function safeText(value: unknown, max: number, required: boolean) {
  if (typeof value !== "string") throw new Error("Invalid profile text.");
  const result = value.trim().normalize("NFC");
  if ((required && !result) || Array.from(result).length > max || /[\u0000-\u001f\u007f]/u.test(result)) {
    throw new Error("Invalid profile text.");
  }
  return result;
}

function eventBytes(id: string) {
  if (!/^[a-f0-9]{64}$/.test(id)) throw new Error("Invalid event ID.");
  return Uint8Array.from(id.match(/../g)!, value => parseInt(value, 16));
}

export class Profiles {
  private readonly chain: Client;
  private readonly rpc = new Server(TESTNET_RPC, { timeout: 10_000 });

  constructor(private readonly db: DatabaseSync, private readonly sessions: WalletSessions, contractId: string) {
    if (!StrKey.isValidContract(contractId)) throw new Error("Invalid contract.");
    this.chain = new Client({ contractId, networkPassphrase: TESTNET_PASSPHRASE, rpcUrl: TESTNET_RPC });
    db.exec(`CREATE TABLE IF NOT EXISTS profiles (
      event_id TEXT NOT NULL, address TEXT NOT NULL, alias TEXT NOT NULL,
      interests TEXT NOT NULL, availability TEXT NOT NULL, opted_in INTEGER NOT NULL CHECK(opted_in IN (0, 1)),
      PRIMARY KEY(event_id, address)
    ) STRICT`);
  }

  private account(token: string) {
    const address = this.sessions.resolve(token);
    if (!address) throw new Error("Sign in again.");
    return address;
  }

  private async member(eventId: Uint8Array, address: string) {
    const tx = await this.chain.read_member({event_id: eventId, attendee: address});
    if (tx.simulation && Api.isSimulationError(tx.simulation)) {
      if (tx.simulation.error.includes("Error(Contract, #3)")) return undefined;
      throw new Error("Membership could not be verified.");
    }
    return tx.result.unwrap();
  }

  get(token: string, eventId: string) {
    const address = this.account(token);
    eventBytes(eventId);
    const row = this.db.prepare("SELECT alias, interests, availability, opted_in FROM profiles WHERE event_id = ? AND address = ?").get(eventId, address) as {alias:string; interests:string; availability:string; opted_in:number} | undefined;
    return row && {alias:row.alias, interests:JSON.parse(row.interests) as string[], availability:row.availability, optedIn:row.opted_in === 1};
  }
  async put(token: string, eventId: string, input: Input) {
    const address = this.account(token);
    const id = eventBytes(eventId);
    if (typeof input.optedIn !== "boolean" || !Array.isArray(input.interests) || input.interests.length > 12) throw new Error("Invalid profile.");
    const alias = safeText(input.alias, 50, true);
    const availability = safeText(input.availability, 120, false);
    const interests = [...new Set(input.interests.map(value => safeText(value, 30, true)))].sort();
    const existing = this.db.prepare("SELECT 1 FROM profiles WHERE event_id = ? AND address = ?").get(eventId, address);
    if (input.optedIn || !existing) {
      const member = await this.member(id, address);
      if (!member) throw new Error("A community membership request is required.");
      if (input.optedIn && (!member.approved || member.used)) throw new Error("An approved unused membership is required.");
      const event = (await this.chain.read_event({event_id: id})).result.unwrap();
      const now = BigInt((await this.rpc.getLatestLedger()).closeTime);
      if (event.closed || now >= event.expires_at) throw new Error("This event has closed.");
    }
    this.db.prepare(`INSERT INTO profiles(event_id,address,alias,interests,availability,opted_in)
      VALUES(?,?,?,?,?,?) ON CONFLICT(event_id,address) DO UPDATE SET
      alias=excluded.alias, interests=excluded.interests, availability=excluded.availability, opted_in=excluded.opted_in`)
      .run(eventId, address, alias, JSON.stringify(interests), availability, input.optedIn ? 1 : 0);
  }

  remove(token: string, eventId: string) {
    const address = this.account(token);
    eventBytes(eventId);
    this.db.prepare("DELETE FROM profiles WHERE event_id = ? AND address = ?").run(eventId, address);
  }

  async matches(token: string, eventId: string): Promise<Profile[]> {
    const address = this.account(token);
    const id = eventBytes(eventId);
    const own = this.db.prepare("SELECT interests FROM profiles WHERE event_id = ? AND address = ? AND opted_in = 1").get(eventId, address) as { interests: string } | undefined;
    if (!own) throw new Error("Opt in to discover people.");
    const [member, event, latest] = await Promise.all([
      this.member(id, address), this.chain.read_event({event_id: id}), this.rpc.getLatestLedger()
    ]);
    if (!member?.approved || member.used) throw new Error("An approved unused membership is required.");
    const state = event.result.unwrap();
    if (state.closed || BigInt(latest.closeTime) >= state.expires_at) throw new Error("This event has closed.");
    const rows = this.db.prepare("SELECT address FROM profiles WHERE event_id = ? AND opted_in = 1 AND address <> ? ORDER BY address").all(eventId, address) as {address: string}[];
    const myInterests = new Set(JSON.parse(own.interests) as string[]);
    const matches: (Profile & { score: number })[] = [];
    for (const row of rows) {
      const candidate = await this.member(id, row.address);
      if (!candidate?.approved || candidate.used || Buffer.from(candidate.community).equals(Buffer.from(member.community))) continue;

      const current = this.db.prepare("SELECT alias, interests, availability FROM profiles WHERE event_id = ? AND address = ? AND opted_in = 1").get(eventId,row.address) as {alias:string;interests:string;availability:string} | undefined;
      if (!current) continue;
      const latestInterests = JSON.parse(current.interests) as string[];
      const latestShared = latestInterests.filter(interest => myInterests.has(interest));
      matches.push({ address: row.address, alias: current.alias, availability: current.availability, interests: latestShared, score: latestShared.length });
    }
    if (!this.db.prepare("SELECT 1 FROM profiles WHERE event_id = ? AND address = ? AND opted_in = 1").get(eventId,address)) throw new Error("Opt in to discover people.");
    matches.sort((a, b) => b.score - a.score || a.address.localeCompare(b.address));
    return matches.map(({score: _score, ...profile}) => profile);
  }
}
