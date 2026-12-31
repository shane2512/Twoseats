import { limit, services } from "../../../../../lib/server/services";
import { recentEventRecords } from "../../../../../lib/server/recent-events";
import { Client } from "../../../../../lib/stellar/v2/client";
import { TESTNET_PASSPHRASE, TESTNET_RPC } from "../../../../../lib/stellar/client";

export const runtime = "nodejs";
export async function GET(_request:Request,{params}:{params:Promise<{id:string}>}) {
  try {
    const {id}=await params;
    const contractId=process.env.NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID;
    if (!contractId) throw new Error("Not configured.");
    const {db,metadata:store}=await services();
    await limit(db,"public-communities",120);
    const records=(await recentEventRecords(contractId,id,"community")).slice(-30);
    const chain=new Client({contractId,networkPassphrase:TESTNET_PASSPHRASE,rpcUrl:TESTNET_RPC});
    const communities=await Promise.all(records.map(async record=>{
      const [bytes,admin]=record.value as [Uint8Array,string];
      const communityId=Buffer.from(bytes).toString("hex");
      const community=(await chain.read_community({event_id:Buffer.from(id,"hex"),id:bytes})).result.unwrap();
      if (community.admin!==admin) throw new Error("Community state mismatch.");
      let name="Public details unavailable";
      let description="";
      try {
        const metadata=await store.get(Buffer.from(community.metadata).toString("hex"));
        if(metadata?.kind==="community") { name=metadata.name; description=metadata.description; }
      } catch { /* Community state remains available if metadata is unavailable. */ }
      return {id:communityId,admin,approved:community.approved,name,description};
    }));
    return Response.json({communities,limited:true},{headers:{"Cache-Control":"no-store"}});
  } catch {
    return Response.json({error:"Recent communities are unavailable. Use a community ID."},{status:503,headers:{"Cache-Control":"no-store"}});
  }
}
