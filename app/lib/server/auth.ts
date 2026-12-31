import { createHash, randomBytes } from "node:crypto";
import type { Database } from "./database.js";
import { Keypair, Networks, StrKey } from "@stellar/stellar-sdk";

const challengeSeconds = 300;
const sessionSeconds = 3600;

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export class WalletSessions {
  constructor(private readonly db: Database, private readonly origin: string) {
    const url = new URL(origin);
    if (url.origin !== origin || (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1")) {
      throw new Error("Configure the exact HTTPS site origin.");
    }
  }

  async issue(address: string, now = Math.floor(Date.now() / 1000)) {
    if (!StrKey.isValidEd25519PublicKey(address)) throw new Error("Invalid account.");
    const nonce = randomBytes(32).toString("hex");
    const expiry = now + challengeSeconds;
    await this.db.transaction(async tx => {
      await tx.run("DELETE FROM wallet_challenges WHERE expires <= ?", now);
      const global = await tx.get("SELECT CAST(COUNT(*) AS INTEGER) AS count FROM wallet_challenges WHERE issued > ?", now - 60) as { count: number };
      if (global.count >= 100) throw new Error("Too many authentication requests. Try again later.");
      const count = await tx.get("SELECT CAST(COUNT(*) AS INTEGER) AS count FROM wallet_challenges WHERE address = ? AND issued > ?", address, now - 60) as { count: number };
      if (count.count >= 5) throw new Error("Too many authentication requests. Try again later.");
      await tx.run("INSERT INTO wallet_challenges VALUES (?, ?, ?, ?)", nonce, address, now, expiry);
    });
    return { nonce, message: this.message(address, nonce, expiry), expiry };
  }

  async verify(address: string, nonce: string, signature: Uint8Array, now = Math.floor(Date.now() / 1000)) {
    if (!StrKey.isValidEd25519PublicKey(address) || !/^[a-f0-9]{64}$/.test(nonce) || signature.length !== 64) {
      throw new Error("Invalid wallet authentication.");
    }
    return this.db.transaction(async tx => {
      const row = await tx.get("DELETE FROM wallet_challenges WHERE nonce = ? RETURNING address, expires", nonce) as { address: string; expires: number } | undefined;
      if (!row || row.address !== address || row.expires <= now ||
          !Keypair.fromPublicKey(address).verifyMessage(this.message(address, nonce, row.expires), signature)) {
        throw new Error("Invalid or expired wallet authentication.");
      }
      const token = randomBytes(32).toString("base64url");
      await tx.run("DELETE FROM wallet_sessions WHERE expires <= ?", now);
      await tx.run("INSERT INTO wallet_sessions VALUES (?, ?, ?)", digest(token), address, now + sessionSeconds);
      return token;
    });
  }

  async resolve(token: string, now = Math.floor(Date.now() / 1000)) {
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return undefined;
    const row = await this.db.get("SELECT address FROM wallet_sessions WHERE token_hash = ? AND expires > ?", digest(token), now) as { address: string } | undefined;
    return row?.address;
  }

  async revoke(token: string) {
    await this.db.run("DELETE FROM wallet_sessions WHERE token_hash = ?", digest(token));
  }

  private message(address: string, nonce: string, expiry: number) {
    return `TwoSeats authentication\nOrigin: ${this.origin}\nNetwork: ${Networks.TESTNET}\nAccount: ${address}\nNonce: ${nonce}\nExpires: ${expiry}`;
  }
}
