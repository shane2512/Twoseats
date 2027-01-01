import {forward,identity} from "../../../../lib/server/ingress";
import {SignInLimit,limited,budget} from "../../../../lib/server/auth";
import { cookies } from "next/headers";
import { assertOrigin, jsonBody, services } from "../../../../lib/server/services";

export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const body=await jsonBody(request);
    const payload=JSON.stringify(body);
    const upstream=await forward(request,"verify",payload);
    if(upstream)return upstream;
    const { db, sessions, origin } = await services();
    assertOrigin(request, origin);
    const client=identity(request.headers,"verify",payload,origin);
    if (typeof body.address !== "string" || typeof body.nonce !== "string" ||
        typeof body.signature !== "string" || !/^[A-Za-z0-9+/]{86}==$/.test(body.signature)) throw new Error("Invalid signature.");
    await budget(db,"verify",client,body.address,Math.floor(Date.now()/1000),body.nonce);
    const token = await sessions.verify(body.address, body.nonce, Buffer.from(body.signature, "base64"));
    (await cookies()).set("twoseats_session", token, {
      httpOnly:true, secure:origin.startsWith("https:"), sameSite:"strict", path:"/", maxAge:3600
    });
    return Response.json({address:body.address}, {headers:{"Cache-Control":"no-store"}});
  } catch (error) {
    if(error instanceof SignInLimit)return limited(error);
    return Response.json({error:"Wallet verification failed."}, {status:401, headers:{"Cache-Control":"no-store"}});
  }
}
