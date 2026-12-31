import { cookies } from "next/headers";
import { limit, services } from "../../../../../lib/server/services";

export const runtime = "nodejs";
type Context = {params: Promise<{id:string}>};
export async function GET(request: Request, {params}: Context) {
  try {
    const {db, profiles, sessions} = await services();
    const token = (await cookies()).get("twoseats_session")?.value || "";
    const account=await sessions.resolve(token);
    if (!account || request.headers.get("X-Wallet")!==account) throw new Error("Sign in again.");
    await limit(db, token, 30);
    const matches = await profiles.matches(token, (await params).id);
    if (await sessions.resolve(token)!==account) throw new Error("Session expired.");
    return Response.json({matches}, {headers:{"Cache-Control":"no-store"}});
  } catch {
    return Response.json({error:"Could not load matches. Check your sign-in and membership."}, {status:400, headers:{"Cache-Control":"no-store"}});
  }
}
