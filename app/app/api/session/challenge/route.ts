import { assertOrigin, jsonBody, services } from "../../../../lib/server/services";

export const runtime = "nodejs";
export async function POST(request: Request) {
  try {
    const { sessions, origin } = await services();
    assertOrigin(request, origin);
    const body = await jsonBody(request);
    if (typeof body.address !== "string") throw new Error("Invalid account.");
    return Response.json(await sessions.issue(body.address), {headers: {"Cache-Control":"no-store"}});
  } catch {
    return Response.json({error:"Unable to start wallet sign-in."}, {status:400, headers:{"Cache-Control":"no-store"}});
  }
}
