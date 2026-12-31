import { cookies } from "next/headers";
import { assertOrigin, jsonBody, limit, services } from "../../../../../lib/server/services";

export const runtime = "nodejs";
type Context = {params: Promise<{id:string}>};
export async function GET(request: Request, {params}: Context) {
  try {
    const {db, profiles, sessions} = await services();
    const token = (await cookies()).get("twoseats_session")?.value || "";
    const account=await sessions.resolve(token);
    if (!account || (request.headers.has("X-Wallet") && request.headers.get("X-Wallet")!==account)) throw new Error("Sign in again.");
    await limit(db, token, 30);
    return Response.json({profile:await profiles.get(token, (await params).id) || null}, {headers:{"Cache-Control":"no-store"}});
  } catch {
    return Response.json({error:"Could not load your profile."}, {status:400, headers:{"Cache-Control":"no-store"}});
  }
}export async function PUT(request: Request, {params}: Context) {
  try {
    const {db, profiles, sessions, origin} = await services();
    assertOrigin(request, origin);
    const token = (await cookies()).get("twoseats_session")?.value || "";
    const account=await sessions.resolve(token);
    if (!account || (request.headers.has("X-Wallet") && request.headers.get("X-Wallet")!==account)) throw new Error("Sign in again.");
    await limit(db, token, 30);
    const input = await jsonBody(request);
    await profiles.put(token, (await params).id, {alias:input.alias, interests:input.interests, availability:input.availability, optedIn:input.optedIn});
    return Response.json({ok:true}, {headers:{"Cache-Control":"no-store"}});
  } catch {
    return Response.json({error:"Could not save profile. Check your membership and try again."}, {status:400, headers:{"Cache-Control":"no-store"}});
  }
}
export async function DELETE(request: Request, {params}: Context) {
  try {
    const {db, profiles, sessions, origin} = await services();
    assertOrigin(request, origin);
    const token = (await cookies()).get("twoseats_session")?.value || "";
    const account=await sessions.resolve(token);
    if (!account || (request.headers.has("X-Wallet") && request.headers.get("X-Wallet")!==account)) throw new Error("Sign in again.");
    await limit(db, token, 30);
    await profiles.remove(token, (await params).id);
    return Response.json({ok:true}, {headers:{"Cache-Control":"no-store"}});
  } catch {
    return Response.json({error:"Could not delete profile. Sign in and try again."}, {status:400, headers:{"Cache-Control":"no-store"}});
  }
}
