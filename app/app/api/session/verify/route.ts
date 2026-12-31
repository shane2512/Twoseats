import { cookies } from "next/headers";
import { assertOrigin, jsonBody, limit, services } from "../../../../lib/server/services";

export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const { db, sessions, origin } = await services();
    assertOrigin(request, origin);
    const body = await jsonBody(request);
    if (typeof body.address !== "string" || typeof body.nonce !== "string" ||
        typeof body.signature !== "string" || !/^[A-Za-z0-9+/]{86}==$/.test(body.signature)) throw new Error("Invalid signature.");
    await limit(db, "verify-global", 300);
    await limit(db, "verify:" + body.nonce, 10);
    const token = await sessions.verify(body.address, body.nonce, Buffer.from(body.signature, "base64"));
    (await cookies()).set("twoseats_session", token, {
      httpOnly:true, secure:origin.startsWith("https:"), sameSite:"strict", path:"/", maxAge:3600
    });
    return Response.json({address:body.address}, {headers:{"Cache-Control":"no-store"}});
  } catch {
    return Response.json({error:"Wallet verification failed."}, {status:401, headers:{"Cache-Control":"no-store"}});
  }
}
