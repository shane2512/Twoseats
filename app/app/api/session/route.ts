import { cookies } from "next/headers";
import { assertOrigin, services } from "../../../lib/server/services";

export const runtime = "nodejs";
export async function DELETE(request: Request) {
  try {
    const { sessions, origin } = services();
    assertOrigin(request, origin);
    const jar = await cookies();
    const token = jar.get("twoseats_session")?.value;
    if (token) sessions.revoke(token);
    jar.delete("twoseats_session");
    return Response.json({ok:true}, {headers:{"Cache-Control":"no-store"}});
  } catch {
    return Response.json({error:"Unable to sign out."}, {status:400, headers:{"Cache-Control":"no-store"}});
  }
}
