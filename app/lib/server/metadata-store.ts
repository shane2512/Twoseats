import type { Database } from "./database.js";
import { communityMetadata, eventMetadata, metadataHash } from "../metadata.js";

type Metadata = ReturnType<typeof eventMetadata> | ReturnType<typeof communityMetadata>;

export class MetadataStore {
  constructor(private readonly db: Database) {}

  async put(input: Record<string, unknown>) {
    const value = input.kind === "event" ? eventMetadata({
      title: input.title, description: input.description, opensAt: input.opensAt, expiresAt: input.expiresAt,
    }) : input.kind === "community" ? communityMetadata({
      name: input.name, description: input.description,
    }) : undefined;
    if (!value) throw new Error("Invalid metadata kind.");
    const hash = Buffer.from(await metadataHash(value)).toString("hex");
    const body = JSON.stringify(value);
    await this.db.run("INSERT INTO public_metadata VALUES (?, ?) ON CONFLICT DO NOTHING", hash, body);
    const existing = await this.db.get("SELECT body FROM public_metadata WHERE hash = ?", hash) as {body:string};
    if (existing.body !== body) throw new Error("Metadata hash conflict.");
    return {hash, value};
  }

  async get(hash: string): Promise<Metadata | undefined> {
    if (!/^[a-f0-9]{64}$/.test(hash)) throw new Error("Invalid metadata hash.");
    const row = await this.db.get("SELECT body FROM public_metadata WHERE hash = ?", hash) as {body:string} | undefined;
    if (!row) return undefined;
    return verifiedMetadata(hash, JSON.parse(row.body));
  }
}

export async function verifiedMetadata(hash: string, input: Record<string, unknown>) {
  const normalized = input.kind === "event" ? eventMetadata({
    title: input.title, description: input.description, opensAt: input.opensAt, expiresAt: input.expiresAt,
  }) : input.kind === "community" ? communityMetadata({name:input.name, description:input.description}) : undefined;
  if (!normalized || Buffer.from(await metadataHash(normalized)).toString("hex") !== hash) throw new Error("Metadata integrity check failed.");
  return normalized;
}
