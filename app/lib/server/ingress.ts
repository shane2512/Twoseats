import {createHmac,timingSafeEqual} from "node:crypto";
import {isIP} from "node:net";

type Route="challenge"|"verify";
function mac(value:string){
  const secret=process.env.TWOSEATS_INGRESS_SECRET;
  if(!secret || secret.length<32)throw new Error("Missing private ingress configuration.");
  return createHmac("sha256",secret).update(value).digest("hex");
}

export function forwarded(headers:Headers,route:Route,body:string,now=Date.now()){
  const ip=headers.get("x-vercel-forwarded-for")||"";
  if(!isIP(ip)||ip.includes("%"))throw new Error("Missing platform identity.");
  // Group IPv6 privacy addresses on the same /64. Never forward the raw address.
  const network=isIP(ip)===6?new URL("http://["+ip+"]").hostname.slice(1,-1):ip;
  const [left,right]=network.split("::");
  const prefix=right===undefined?left.split(":"):[
    ...left.split(":").filter(Boolean),
    ...Array(8-left.split(":").filter(Boolean).length-right.split(":").filter(Boolean).length).fill("0"),
    ...right.split(":").filter(Boolean)
  ];
  const client=mac(prefix.slice(0,4).join(":"));
  const origin=headers.get("origin")||"";
  const proof=mac(JSON.stringify([route,origin,client,now,body]));
  return {"content-type":"application/json",origin,"x-two-client":client,"x-two-time":String(now),"x-two-proof":proof};
}

export function identity(headers:Headers,route:Route,body:string,origin:string,now=Date.now()){
  if(!process.env.RENDER && /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin))return "loopback";
  const client=headers.get("x-two-client")||"";
  const time=Number(headers.get("x-two-time"));
  const proof=headers.get("x-two-proof")||"";
  if(!/^[a-f0-9]{64}$/.test(client)||!Number.isSafeInteger(time)||Math.abs(now-time)>30000||
      !/^[a-f0-9]{64}$/.test(proof)||!timingSafeEqual(Buffer.from(proof),Buffer.from(mac(JSON.stringify([route,origin,client,time,body])))))
    throw new Error("Untrusted ingress.");
  return client;
}

// Only these two server routes terminate at Vercel. Never relay caller headers or follow redirects.
export async function forward(request:Request,route:Route,body:string){
  const backend=process.env.TWOSEATS_BACKEND_URL;
  if(!backend)return;
  if(!process.env.VERCEL || !/^https:\/\/[a-z0-9-]+\.onrender\.com$/.test(backend))throw new Error("Invalid ingress.");
  const upstream=await fetch(backend+"/api/session/"+route,{method:"POST",redirect:"error",cache:"no-store",
    headers:forwarded(request.headers,route,body),body,signal:AbortSignal.timeout(15000)});
  const headers=new Headers({"Content-Type":"application/json","Cache-Control":"no-store"});
  for(const key of ["retry-after","set-cookie"]){
    const value=upstream.headers.get(key);
    if(value)headers.set(key,value);
  }
  return new Response(upstream.body,{status:upstream.status,headers});
}
