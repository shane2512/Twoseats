import { createHash, randomBytes } from "node:crypto";
import type { Database } from "./database.js";
import { Keypair, StrKey } from "@stellar/stellar-sdk";
import { signInMessage } from "../stellar/challenge.js";

const challengeSeconds = 300;
const sessionSeconds = 3600;

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export class SignInLimit extends Error {
  readonly name="SignInLimit";
  constructor(readonly seconds:number) {
    super("Too many sign-in requests. Wait "+seconds+" seconds, then try again.");
  }
}

export function limited(error:unknown) {
  // Next route bundles can share the service without sharing its class identity.
  if(!(error instanceof Error) || error.name!=="SignInLimit" || !("seconds" in error) || !Number.isSafeInteger(error.seconds))return;

  return Response.json({error:error.message},{status:429,headers:{
    "Retry-After":String(error.seconds),"Cache-Control":"no-store"
  }});
}

// SQLite BEGIN IMMEDIATE and the PostgreSQL transaction lock serialize all buckets.
// Keep attempts separate from nonces so consuming one never replenishes a budget.
export async function budget(db:Database,kind:"issue"|"verify",client:string,address:string,now:number,nonce?:string){
  const buckets:[string,number][]=[
    ["network:"+client,180],["wallet-network:"+client+":"+address,5],
    ["wallet:"+address,40],["emergency",3000]
  ];
  if(nonce)buckets.unshift(["nonce:"+nonce,10]);
  await db.transaction(async tx=>{
    await tx.run("DELETE FROM request_limits WHERE time <= ?",now-60);
    for(const [key,max] of buckets){
      const id=digest("session:"+kind+":"+key);
      const row=await tx.get("SELECT COUNT(*) AS n, MIN(time) AS first FROM request_limits WHERE key = ?",id);
      if(Number(row?.n)>=max)throw new SignInLimit(Math.max(1,Number(row?.first)+60-now));
      await tx.run("INSERT INTO request_limits VALUES (?,?)",id,now);
    }
  });
}

export class WalletSessions {
  constructor(private readonly db: Database, private readonly origin: string) {
    const url = new URL(origin);
    if (url.origin !== origin || (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1")) {
      throw new Error("Configure the exact HTTPS site origin.");
    }
  }

  private tokenId(token: string) {
    return digest(this.origin + "\n" + token);
  }

  async issue(address: string, now = Math.floor(Date.now() / 1000), client = "local") {
    if (!StrKey.isValidEd25519PublicKey(address)) throw new Error("Invalid account.");
    await budget(this.db,"issue",client,address,now);
    const nonce = randomBytes(32).toString("hex");
    const expiry = now + challengeSeconds;
    await this.db.transaction(async tx => {
      await tx.run("DELETE FROM wallet_challenges WHERE expires <= ?", now);
      await tx.run("INSERT INTO wallet_challenges VALUES (?, ?, ?, ?)", nonce, address, now, expiry);
    });
    return { nonce, message: signInMessage(this.origin, address, nonce, expiry), expiry };
  }

  async verify(address: string, nonce: string, signature: Uint8Array, now = Math.floor(Date.now() / 1000)) {
    if (!StrKey.isValidEd25519PublicKey(address) || !/^[a-f0-9]{64}$/.test(nonce) || signature.length !== 64) {
      throw new Error("Invalid wallet authentication.");
    }
    return this.db.transaction(async tx => {
      const row = await tx.get("DELETE FROM wallet_challenges WHERE nonce = ? RETURNING address, expires", nonce) as { address: string; expires: number } | undefined;
      if (!row || row.address !== address || row.expires <= now ||
          !Keypair.fromPublicKey(address).verifyMessage(signInMessage(this.origin, address, nonce, row.expires), signature)) {
        throw new Error("Invalid or expired wallet authentication.");
      }
      const token = randomBytes(32).toString("base64url");
      await tx.run("DELETE FROM wallet_sessions WHERE expires <= ?", now);
      await tx.run("INSERT INTO wallet_sessions VALUES (?, ?, ?)", this.tokenId(token), address, now + sessionSeconds);
      return token;
    });
  }

  async resolve(token: string, now = Math.floor(Date.now() / 1000)) {
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return undefined;
    const row = await this.db.get("SELECT address FROM wallet_sessions WHERE token_hash = ? AND expires > ?", this.tokenId(token), now) as { address: string } | undefined;
    return row?.address;
  }

  async revoke(token: string) {
    await this.db.run("DELETE FROM wallet_sessions WHERE token_hash = ?", this.tokenId(token));
  }
}
