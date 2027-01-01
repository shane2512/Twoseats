import { cookies } from "next/headers";
import { services, limit } from "../../../../../../../lib/server/services";
import {coverageFor,activityScope} from "../../../../../../../lib/server/activity-index";
import {hex,membership} from "../../../../../../../lib/stellar/onboarding";
import { Client } from "../../../../../../../lib/stellar/v2/client";
import { TESTNET_PASSPHRASE, TESTNET_RPC } from "../../../../../../../lib/stellar/client";

export const runtime = "nodejs";
export async function GET(request:Request,{params}:{params:Promise<{id:string;communityId:string}>}) {
  try {
    const {id,communityId}=await params;
    if (!/^[a-f0-9]{64}$/.test(id) || !/^[a-f0-9]{64}$/.test(communityId)) throw new Error("Invalid ID.");
    const {sessions,db}=await services();
    const token=(await cookies()).get("twoseats_session")?.value || "";
    const account=await sessions.resolve(token);
    if(!account || request.headers.get("X-Wallet")!==account) throw new Error("Sign in.");
    await limit(db,token,20);
    const contractId=process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID;
    if(!contractId) throw new Error("Not configured.");
    const chain=new Client({contractId,networkPassphrase:TESTNET_PASSPHRASE,rpcUrl:TESTNET_RPC});
    const community=(await chain.read_community({event_id:Buffer.from(id,"hex"),id:Buffer.from(communityId,"hex")})).result.unwrap();
    if(!community.approved || community.admin!==account) throw new Error("Connect the community admin wallet.");
    const coverage=await coverageFor(db);
    let limited=!coverage.complete;
    const rows=await db.all("SELECT account FROM activity_keys WHERE scope=? AND event=? AND kind='membership' ORDER BY ledger DESC",activityScope(),id);
    const members=[];
    for(let i=0;i<rows.length;i+=5){
      const batch=await Promise.allSettled(rows.slice(i,i+5).map(async row=>{
        const address=String(row.account);
        const record=await membership(id,address);
        if(record && hex(record.community)===communityId)return {address,approved:record.approved};
      }));
      for(const result of batch){
        if(result.status==="rejected")limited=true;
        else if(result.value)members.push(result.value);
      }
    }
    if(await sessions.resolve(token)!==account)throw new Error("Session expired.");
    return Response.json({members,limited,coverage},{headers:{"Cache-Control":"no-store"}});
  } catch {
    return Response.json({error:"Recent requests are unavailable. Check the admin wallet and use an attendee address."},{status:403,headers:{"Cache-Control":"no-store"}});
  }
}
