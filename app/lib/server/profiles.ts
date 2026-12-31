import type { Database } from "./database.js";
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

  constructor(private readonly db: Database, private readonly sessions: WalletSessions, contractId: string) {
    if (!StrKey.isValidContract(contractId)) throw new Error("Invalid contract.");
    this.chain = new Client({ contractId, networkPassphrase: TESTNET_PASSPHRASE, rpcUrl: TESTNET_RPC });
  }

  private async account(token: string) {
    const address = await this.sessions.resolve(token);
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

  async get(token: string, eventId: string) {
    const address = await this.account(token);
    eventBytes(eventId);
    const row = await this.db.get("SELECT alias, interests, availability, opted_in FROM profiles WHERE event_id = ? AND address = ?", eventId, address) as {alias:string; interests:string; availability:string; opted_in:number} | undefined;
    return row && {alias:row.alias, interests:JSON.parse(row.interests) as string[], availability:row.availability, optedIn:row.opted_in === 1};
  }
  async put(token: string, eventId: string, input: Input) {
    const address = await this.account(token);
    const id = eventBytes(eventId);
    if (typeof input.optedIn !== "boolean" || !Array.isArray(input.interests) || input.interests.length > 12) throw new Error("Invalid profile.");
    const alias = safeText(input.alias, 50, true);
    const availability = safeText(input.availability, 120, false);
    const interests = [...new Set(input.interests.map(value => safeText(value, 30, true)))].sort();
    const existing = await this.db.get("SELECT 1 FROM profiles WHERE event_id = ? AND address = ?", eventId, address);
    if (input.optedIn || !existing) {
      const member = await this.member(id, address);
      if (!member) throw new Error("A community membership request is required.");
      if (input.optedIn && (!member.approved || member.used)) throw new Error("An approved unused membership is required.");
      const event = (await this.chain.read_event({event_id: id})).result.unwrap();
      const now = BigInt((await this.rpc.getLatestLedger()).closeTime);
      if (event.closed || now >= event.expires_at) throw new Error("This event has closed.");
    }
    await this.db.run(`INSERT INTO profiles(event_id,address,alias,interests,availability,opted_in)
      VALUES(?,?,?,?,?,?) ON CONFLICT(event_id,address) DO UPDATE SET
      alias=excluded.alias, interests=excluded.interests, availability=excluded.availability, opted_in=excluded.opted_in`, eventId, address, alias, JSON.stringify(interests), availability, input.optedIn ? 1 : 0);
  }

  async remove(token: string, eventId: string) {
    const address = await this.account(token);
    eventBytes(eventId);
    await this.db.run("DELETE FROM profiles WHERE event_id = ? AND address = ?", eventId, address);
  }

  async matches(token: string, eventId: string): Promise<Profile[]> {
    const address = await this.account(token);
    const id = eventBytes(eventId);
    if (!await this.db.get("SELECT 1 FROM profiles WHERE event_id = ? AND address = ? AND opted_in = 1", eventId, address)) {
      throw new Error("Opt in to discover people.");
    }
    const [member, event, latest] = await Promise.all([
      this.member(id, address), this.chain.read_event({event_id: id}), this.rpc.getLatestLedger()
    ]);
    if (!member?.approved || member.used) throw new Error("An approved unused membership is required.");
    const state = event.result.unwrap();
    if (state.closed || BigInt(latest.closeTime) >= state.expires_at) throw new Error("This event has closed.");
    const rows = await this.db.all("SELECT address FROM profiles WHERE event_id = ? AND opted_in = 1 AND address <> ? ORDER BY address", eventId, address) as {address: string}[];
    const eligible = new Set<string>();
    for (const row of rows) {
      const candidate = await this.member(id, row.address);
      if (!candidate?.approved || candidate.used || Buffer.from(candidate.community).equals(Buffer.from(member.community))) continue;

      eligible.add(row.address);
    }
    // Take one opt-in snapshot after the ledger lookups so withdrawals during the scan are honored.
    const profiles = await this.db.all("SELECT address, alias, interests, availability FROM profiles WHERE event_id = ? AND opted_in = 1", eventId) as {address:string;alias:string;interests:string;availability:string}[];
    const own = profiles.find(p => p.address === address);
    if (!own) throw new Error("Opt in to discover people.");
    const myInterests = new Set(JSON.parse(own.interests) as string[]);
    const matches: (Profile & { score: number })[] = [];
    for (const current of profiles) {
      if (!eligible.has(current.address)) continue;
      const latestInterests = JSON.parse(current.interests) as string[];
      const latestShared = latestInterests.filter(interest => myInterests.has(interest));
      matches.push({ address: current.address, alias: current.alias, availability: current.availability, interests: latestShared, score: latestShared.length });
    }
    matches.sort((a, b) => b.score - a.score || a.address.localeCompare(b.address));
    return matches.map(({score: _score, ...profile}) => profile);
  }
}
