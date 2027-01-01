import { services } from "../../../lib/server/services";

export const dynamic = "force-dynamic";
const headers = { "Cache-Control": "no-store" };

export async function GET() {
  try {
    const {db, origin} = await services();
    const row = await db.get("SELECT contract, origin FROM deployment_config WHERE id=1");
    if (!row || row.contract !== process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID || row.origin !== process.env.TWOSEATS_ORIGIN) {
      throw new Error("Wrong deployment.");
    }
    return Response.json({network:"Testnet", contract:row.contract, origin}, {headers});
  } catch {
    return Response.json({error:"Storage unavailable."}, {status:503, headers});
  }
}
