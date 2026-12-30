import { cookies } from "next/headers";
import { limit, services } from "../../../../../lib/server/services";

export const runtime = "nodejs";
type Context = {params: Promise<{id:string}>};
export async function GET(_request: Request, {params}: Context) {
  try {
    const {db, profiles, sessions} = services();
    const token = (await cookies()).get("twoseats_session")?.value || "";
    if (!sessions.resolve(token)) throw new Error("Sign in again.");
    limit(db, token, 30);
    const matches = await profiles.matches(token, (await params).id);
    return Response.json({matches}, {headers:{"Cache-Control":"no-store"}});
  } catch {
    return Response.json({error:"Could not load matches. Check your sign-in and membership."}, {status:400, headers:{"Cache-Control":"no-store"}});
  }
}
