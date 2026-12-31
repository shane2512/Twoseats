import { verifiedMetadata } from "./metadata-store.js";
import { services } from "./services.js";

export async function publicMetadata(hash: string) {
  const backend = process.env.TWOSEATS_BACKEND_URL;
  if (!backend) return (await services()).metadata.get(hash);
  if (!/^[a-f0-9]{64}$/.test(hash)) throw new Error("Invalid metadata hash.");
  const response = await fetch(backend + "/api/metadata/" + hash, {
    cache: "no-store", redirect: "error", signal: AbortSignal.timeout(5000),
  });
  if (response.status === 404) return;
  if (!response.ok) throw new Error("Metadata unavailable.");
  return verifiedMetadata(hash, await response.json());
}
