import { cookies } from "next/headers";
import { services,limit } from "../../../lib/server/services";
import { walletActivity } from "../../../lib/server/activity";

const headers={"Cache-Control":"private, no-store"};
const unauthorized=()=>Response.json({error:"Sign in to view your activity."},{status:401,headers});

export async function GET(request:Request){
  try{
    const {db,sessions}=services();
    const token=(await cookies()).get("twoseats_session")?.value||"";
    const address=sessions.resolve(token);
    if(!address || address!==request.headers.get("X-Wallet"))return unauthorized();
    limit(db,token,30);
    const result=await walletActivity(address);
    if(sessions.resolve(token)!==address)return unauthorized();
    return Response.json(result,{headers});
  }catch{
    return Response.json({error:"Couldn’t load your activity. Try again in a minute."},{status:503,headers});
  }
}
