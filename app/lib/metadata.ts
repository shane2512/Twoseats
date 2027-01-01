export type EventMetadata = {
  version: 1;
  kind: "event";
  title: string;
  description: string;
  opensAt: string;
  expiresAt: string;
};

export type CommunityMetadata = {
  version: 1;
  kind: "community";
  name: string;
  description: string;
};

function text(value: unknown, max: number, required: boolean): string {
  if (typeof value !== "string") throw new Error("Text is required.");
  const trimmed = value.trim().normalize("NFC");
  if ((required && !trimmed) || Array.from(trimmed).length > max || /[\u0000-\u001f\u007f]/u.test(trimmed)) {
    throw new Error("Invalid text length or control characters.");
  }
  return trimmed;
}

function timestamp(value: unknown): string {
  if (typeof value !== "string" || !/^(0|[1-9]\d*)$/.test(value)) throw new Error("Invalid ledger timestamp.");
  const seconds = BigInt(value);
  if (seconds > 18_446_744_073_709_551_615n) throw new Error("Invalid ledger timestamp.");
  return seconds.toString();
}

export function eventMetadata(input: {
  title: unknown; description: unknown; opensAt: unknown; expiresAt: unknown;
}): EventMetadata {
  const opensAt = timestamp(input.opensAt);
  const expiresAt = timestamp(input.expiresAt);
  if (BigInt(opensAt) >= BigInt(expiresAt)) throw new Error("The event must end after it opens.");
  return {
    version: 1, kind: "event",
    title: text(input.title, 100, true),
    description: text(input.description, 500, true),
    opensAt, expiresAt,
  };
}

export function communityMetadata(input: { name: unknown; description: unknown }): CommunityMetadata {
  return {
    version: 1, kind: "community",
    name: text(input.name, 80, true),
    description: text(input.description, 500, false),
  };
}

export async function metadataHash(metadata: EventMetadata | CommunityMetadata): Promise<Uint8Array> {
  const canonical = metadata.kind === "event" ? eventMetadata(metadata) : communityMetadata(metadata);
  const encoded = new TextEncoder().encode(JSON.stringify(canonical));
  return new Uint8Array(await crypto.subtle.digest("SHA-256", encoded));
}
