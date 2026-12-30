import { cookies } from "next/headers";
import { services, limit } from "../../../../../../../lib/server/services";
import { recentEventRecords } from "../../../../../../../lib/server/recent-events";
import { Client } from "../../../../../../../lib/stellar/v2/client";
import { TESTNET_PASSPHRASE, TESTNET_RPC } from "../../../../../../../lib/stellar/client";

export const runtime = "nodejs";
export async function GET(_request:Request,{params}:{params:Promise<{id:string;communityId:string}>}) {
  try {
    const {id,communityId}=await params;
    if (!/^[a-f0-9]{64}$/.test(id) || !/^[a-f0-9]{64}$/.test(communityId)) throw new Error("Invalid ID.");
    const {sessions,db}=services();
    const token=(await cookies()).get("twoseats_session")?.value || "";
    const account=sessions.resolve(token);
    if(!account) throw new Error("Sign in.");
    limit(db,token,5);
    const contractId=process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID;
    if(!contractId) throw new Error("Not configured.");
    const chain=new Client({contractId,networkPassphrase:TESTNET_PASSPHRASE,rpcUrl:TESTNET_RPC});
    const community=(await chain.read_community({event_id:Buffer.from(id,"hex"),id:Buffer.from(communityId,"hex")})).result.unwrap();
    if(!community.approved || community.admin!==account) throw new Error("Connect the community admin wallet.");
    const records=(await recentEventRecords(contractId,id,"join")).slice(-30);
    const addresses=[...new Set(records.map(record=>record.value as [Uint8Array,string])
      .filter(([community])=>Buffer.from(community).toString("hex")===communityId).map(([,address])=>address))];
    const members=(await Promise.all(addresses.map(async address=>{
      const tx=await chain.read_member({event_id:Buffer.from(id,"hex"),attendee:address});
      try {
        const member=tx.result.unwrap();
        if(Buffer.from(member.community).toString("hex")!==communityId) return undefined;
        return {address,approved:member.approved};
      } catch {return undefined;}
    }))).filter(Boolean);
    return Response.json({members,limited:true},{headers:{"Cache-Control":"no-store"}});
  } catch {
    return Response.json({error:"Recent requests are unavailable. Check the admin wallet and use an attendee address."},{status:403,headers:{"Cache-Control":"no-store"}});
  }
}
