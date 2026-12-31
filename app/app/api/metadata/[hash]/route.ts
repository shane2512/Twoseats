import { services } from "../../../../lib/server/services";

export const runtime = "nodejs";
export async function GET(_request: Request, {params}: {params:Promise<{hash:string}>}) {
  try {
    const metadata = await (await services()).metadata.get((await params).hash);
    if (!metadata) return Response.json({error:"Metadata not found."}, {status:404});
    return Response.json(metadata, {headers:{"Cache-Control":"public, max-age=3600"}});
  } catch {
    return Response.json({error:"Metadata unavailable."}, {status:503, headers:{"Cache-Control":"no-store"}});
  }
}
