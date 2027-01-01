import {forward,identity} from "../../../../lib/server/ingress";
import {SignInLimit,limited} from "../../../../lib/server/auth";
import { assertOrigin, jsonBody, services } from "../../../../lib/server/services";

export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const body=await jsonBody(request);
    const payload=JSON.stringify(body);
    const upstream=await forward(request,"challenge",payload);
    if(upstream)return upstream;
    const { sessions, origin } = await services();
    assertOrigin(request, origin);
    const client=identity(request.headers,"challenge",payload,origin);
    if (typeof body.address !== "string") throw new Error("Invalid account.");
    return Response.json(await sessions.issue(body.address,undefined,client), {headers: {"Cache-Control":"no-store"}});
  } catch (error) {
    if(error instanceof SignInLimit)return limited(error);
    return Response.json({error:"Unable to start wallet sign-in."}, {status:400, headers:{"Cache-Control":"no-store"}});
  }
}
