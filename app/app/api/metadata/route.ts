import { cookies } from "next/headers";
import { assertOrigin, jsonBody, limit, services } from "../../../lib/server/services";

export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const {db, sessions, metadata, origin} = services();
    assertOrigin(request, origin);
    const token = (await cookies()).get("twoseats_session")?.value || "";
    if (!sessions.resolve(token)) throw new Error("Sign in again.");
    limit(db, token, 30);
    const result = await metadata.put(await jsonBody(request));
    return Response.json(result, {headers:{"Cache-Control":"no-store"}});
  } catch {
    return Response.json({error:"Could not save public details. Check your sign-in and fields."}, {status:400, headers:{"Cache-Control":"no-store"}});
  }
}
