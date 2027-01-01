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
    const query=new URL(request.url).searchParams;
    const page=await profiles.matches(token,(await params).id,query.get("cursor")||"",request.headers.get("X-Candidate")||"");
    if (await sessions.resolve(token)!==account) throw new Error("Session expired.");
    return Response.json(page, {headers:{"Cache-Control":"no-store"}});
  } catch (error) {
    if(error instanceof Error && error.name==="DiscoveryBusy")return Response.json(
      {error:"Eligibility checks are busy. Retry in a few seconds.",partial:true},
      {status:503,headers:{"Retry-After":"5","Cache-Control":"no-store"}});
    if(error instanceof Error && error.message==="Refresh suggestions.")return Response.json(
      {error:"The attendee list changed. Refresh suggestions to start again."},{status:409,headers:{"Cache-Control":"no-store"}});
    return Response.json({error:"Could not load matches. Check your sign-in and membership."}, {status:400, headers:{"Cache-Control":"no-store"}});
  }
}
