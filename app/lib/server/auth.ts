import { createHash, randomBytes } from "node:crypto";
import { DatabaseSync } from "node:sqlite";
import { Keypair, Networks, StrKey } from "@stellar/stellar-sdk";

const challengeSeconds = 300;
const sessionSeconds = 3600;

function digest(value: string) {
  return createHash("sha256").update(value).digest("hex");
}

export class WalletSessions {
  constructor(private readonly db: DatabaseSync, private readonly origin: string) {
    const url = new URL(origin);
    if (url.origin !== origin || (url.protocol !== "https:" && url.hostname !== "localhost" && url.hostname !== "127.0.0.1")) {
      throw new Error("Configure the exact HTTPS site origin.");
    }
    db.exec(`
      CREATE TABLE IF NOT EXISTS wallet_challenges (
        nonce TEXT PRIMARY KEY, address TEXT NOT NULL, issued INTEGER NOT NULL, expires INTEGER NOT NULL
      ) STRICT;
      CREATE TABLE IF NOT EXISTS wallet_sessions (
        token_hash TEXT PRIMARY KEY, address TEXT NOT NULL, expires INTEGER NOT NULL
      ) STRICT;
    `);
  }

  issue(address: string, now = Math.floor(Date.now() / 1000)) {
    if (!StrKey.isValidEd25519PublicKey(address)) throw new Error("Invalid account.");
    const nonce = randomBytes(32).toString("hex");
    const expiry = now + challengeSeconds;
    this.db.exec("BEGIN IMMEDIATE");
    try {
      this.db.prepare("DELETE FROM wallet_challenges WHERE expires <= ?").run(now);
      const global = this.db.prepare("SELECT COUNT(*) AS count FROM wallet_challenges WHERE issued > ?").get(now - 60) as { count: number };
      if (global.count >= 100) throw new Error("Too many authentication requests. Try again later.");
      const count = this.db.prepare("SELECT COUNT(*) AS count FROM wallet_challenges WHERE address = ? AND issued > ?").get(address, now - 60) as { count: number };
      if (count.count >= 5) throw new Error("Too many authentication requests. Try again later.");
      this.db.prepare("INSERT INTO wallet_challenges VALUES (?, ?, ?, ?)").run(nonce, address, now, expiry);
      this.db.exec("COMMIT");
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }    return { nonce, message: this.message(address, nonce, expiry), expiry };
  }

  verify(address: string, nonce: string, signature: Uint8Array, now = Math.floor(Date.now() / 1000)) {
    if (!StrKey.isValidEd25519PublicKey(address) || !/^[a-f0-9]{64}$/.test(nonce) || signature.length !== 64) {
      throw new Error("Invalid wallet authentication.");
    }
    this.db.exec("BEGIN IMMEDIATE");
    try {
      const row = this.db.prepare("DELETE FROM wallet_challenges WHERE nonce = ? RETURNING address, expires").get(nonce) as { address: string; expires: number } | undefined;
      if (!row || row.address !== address || row.expires <= now ||
          !Keypair.fromPublicKey(address).verifyMessage(this.message(address, nonce, row.expires), signature)) {
        throw new Error("Invalid or expired wallet authentication.");
      }
      const token = randomBytes(32).toString("base64url");
      this.db.prepare("DELETE FROM wallet_sessions WHERE expires <= ?").run(now);
      this.db.prepare("INSERT INTO wallet_sessions VALUES (?, ?, ?)").run(digest(token), address, now + sessionSeconds);
      this.db.exec("COMMIT");
      return token;
    } catch (error) {
      this.db.exec("ROLLBACK");
      throw error;
    }
  }

  resolve(token: string, now = Math.floor(Date.now() / 1000)): string | undefined {
    if (!/^[A-Za-z0-9_-]{43}$/.test(token)) return undefined;
    const row = this.db.prepare("SELECT address FROM wallet_sessions WHERE token_hash = ? AND expires > ?").get(digest(token), now) as { address: string } | undefined;
    return row?.address;
  }

  revoke(token: string) {
    this.db.prepare("DELETE FROM wallet_sessions WHERE token_hash = ?").run(digest(token));
  }

  private message(address: string, nonce: string, expiry: number) {
    return `TwoSeats authentication\nOrigin: ${this.origin}\nNetwork: ${Networks.TESTNET}\nAccount: ${address}\nNonce: ${nonce}\nExpires: ${expiry}`;
  }
}
