import { DatabaseSync } from "node:sqlite";
import { communityMetadata, eventMetadata, metadataHash } from "../metadata.js";

type Metadata = ReturnType<typeof eventMetadata> | ReturnType<typeof communityMetadata>;

export class MetadataStore {
  constructor(private readonly db: DatabaseSync) {
    db.exec("CREATE TABLE IF NOT EXISTS public_metadata (hash TEXT PRIMARY KEY, body TEXT NOT NULL) STRICT");
  }

  async put(input: Record<string, unknown>) {
    const value = input.kind === "event" ? eventMetadata({
      title: input.title, description: input.description, opensAt: input.opensAt, expiresAt: input.expiresAt,
    }) : input.kind === "community" ? communityMetadata({
      name: input.name, description: input.description,
    }) : undefined;
    if (!value) throw new Error("Invalid metadata kind.");
    const hash = Buffer.from(await metadataHash(value)).toString("hex");
    const body = JSON.stringify(value);
    this.db.prepare("INSERT OR IGNORE INTO public_metadata VALUES (?, ?)").run(hash, body);
    const existing = this.db.prepare("SELECT body FROM public_metadata WHERE hash = ?").get(hash) as {body:string};
    if (existing.body !== body) throw new Error("Metadata hash conflict.");
    return {hash, value};
  }

  async get(hash: string): Promise<Metadata | undefined> {
    if (!/^[a-f0-9]{64}$/.test(hash)) throw new Error("Invalid metadata hash.");
    const row = this.db.prepare("SELECT body FROM public_metadata WHERE hash = ?").get(hash) as {body:string} | undefined;
    if (!row) return undefined;
    const input = JSON.parse(row.body) as Record<string, unknown>;
    const normalized = input.kind === "event" ? eventMetadata({
      title: input.title, description: input.description, opensAt: input.opensAt, expiresAt: input.expiresAt,
    }) : input.kind === "community" ? communityMetadata({name:input.name, description:input.description}) : undefined;
    if (!normalized || Buffer.from(await metadataHash(normalized)).toString("hex") !== hash) throw new Error("Metadata integrity check failed.");
    return normalized;
  }
}
