"use client";

import {CoverageNote} from "../../../../../components/coverage";
import type {Coverage} from "../../../../../../lib/server/activity-index";
import {use,useEffect,useRef,useState} from "react";
import QRCode from "qrcode";
import {StrKey} from "@stellar/stellar-sdk";
import {authenticated,hasSession,json} from "../../../../../../lib/stellar/session";
import {hex,invitePath,membership} from "../../../../../../lib/stellar/onboarding";
import {executeQueue,pendingDecision,recoverDecision,reviewDecision,submitDecision,type Decision,type Scope,type Result} from "../../../../../../lib/stellar/approvals";
import {Screen,Action} from "../../../../../components/screen";
import {useWallet} from "../../../../../components/wallet-badge";
import {useOnboarding} from "../../../../../components/use-onboarding";
import ShareEvent from "../../../../../components/share-event";

export default function Members({params}:{params:Promise<{id:string;communityId:string}>}){
  const {id,communityId}=use(params);
  const {address,network}=useWallet();
  return <Dashboard key={id+communityId+address+network} id={id} group={communityId}/>;
}

function Invite({path}:{path:string}){
  const [qr,setQr]=useState("");
  const url=location.origin+path;
  useEffect(()=>{
    void QRCode.toDataURL(url,{scale:4,margin:4}).then(setQr).catch(()=>setQr("failed"));
  },[url]);
  return <section className="panel stack">
    <h2>Invite members</h2>
    {location.protocol!=="https:" && <p className="notice">Local preview only. Sharing with a phone requires the public HTTPS site.</p>}
    <ShareEvent path={path} label="Copy invite link"/>
    <a className="address" href={path}>{url}</a>
    {qr==="failed"?<p role="alert">QR unavailable. Use the link above.</p>:qr && <img className="invite-code" alt="Scan to open this community invitation" src={qr}/>}
    <p>Each attendee requests membership with their own wallet. You review each request.</p>
  </section>;
}

function Dashboard({id,group}:{id:string;group:string}){
  const {address,network,open}=useWallet();
  const {data,error,refresh}=useOnboarding(id,group);
  const base="/events/"+id;
  const admin=data?.community?.admin;
  return <Screen title={data?.name||"Manage members"} label="Community admin · 02 / 02" back={[base,"Event"]} lead={data?.title||"Check registration and manage requests."} art={3}>
    {error?<section className="panel stack"><p role="alert">{error}</p><button onClick={refresh}>Retry</button></section>:
    !data || !data.community?<p role="status">Checking community…</p>:
    <div className="split">
      <div className="stack">
        <section className="panel stack">
          <h2 role="status">{data.closed?"Event closed":data.community.approved?"Approved community":"Waiting for organizer approval"}</h2>
          <p className="address">Admin · {admin}</p>
          {data.closed?<p>Membership and invitations are closed.</p>:!data.community.approved?<><p>We’ll check again every 15 seconds. The organizer can approve you on their dashboard.</p>
            <ShareEvent path={base+"/communities/review?community="+group} label="Copy review link"/></>:null}
          <div className="actions"><button className="quiet" onClick={refresh}>Refresh status</button>{data.community.approved && <a href="#requests">Member requests</a>}</div>
        </section>
        {!data.closed && data.community.approved && <Invite path={invitePath(id,group)}/>}
      </div>
      {data.community.approved && (address===admin && network==="Testnet"?
        <Requests scope={{id,group,admin:address}} closed={data.closed}/>:
        <section id="requests" className="panel stack"><h2>Member requests</h2>
          <p>{address?"Switch to the registered admin on Stellar Testnet.":"Connect the registered admin wallet to review membership."}</p>
          <button onClick={open}>Choose admin wallet</button>
          {!data.closed && <Action quiet href={invitePath(id,group)}>Open invitation</Action>}
        </section>)}
    </div>}
  </Screen>;
}

type Row={address:string;approved:boolean};
function Requests({scope,closed}:{scope:Scope;closed:boolean}){
  const {id,group,admin}=scope;
  const [rows,setRows]=useState<Row[]>();
  const [query,setQuery]=useState("");
  const [selected,setSelected]=useState<string[]>([]);
  const [review,setReview]=useState<Decision[]>([]);
  const [progress,setProgress]=useState<Record<string,Result>>({});
  const [busy,setBusy]=useState(false);
  const [status,setStatus]=useState("");
  const [blocked,setBlocked]=useState(false);
  const [limited,setLimited]=useState(true);
  const [coverage,setCoverage]=useState<Coverage>();
  const mounted=useRef(true);
  const focus=useRef<HTMLDivElement>(null);
  function update(address:string,result:Result){
    setProgress(old=>({...old,[address]:result}));
    if(result.done)setSelected(old=>old.filter(a=>a!==address));
  }
  async function run(task:()=>Promise<void>){
    setBusy(true);setStatus("");
    try{await task();}
    catch(e){setStatus(e instanceof Error?e.message:"Could not verify requests. Retry.");}
    finally{setBusy(false);setBlocked(!!pendingDecision(scope));}
  }
  async function load(prompt:boolean){
    setReview([]);setCoverage(undefined);setLimited(true);
    setStatus("Checking requests…");
    if(!prompt && !await hasSession(admin)){setStatus("");return;}
    const headers=prompt?await authenticated(admin):{"X-Wallet":admin};
    const previous=await recoverDecision(scope);
    if(previous)update(previous.address,previous.state);
    const response=await json(await fetch("/api/events/"+id+"/communities/"+group+"/members",{headers,cache:"no-store"}));
    const list:Row[]=response.members;
    setRows(list);setCoverage(response.coverage);setLimited(response.limited || !response.coverage?.complete);
    setSelected(old=>old.filter(a=>list.some(r=>r.address===a && !r.approved)));
    setStatus("");
  }
  useEffect(()=>{
    mounted.current=true;
    void run(()=>load(false));
    return ()=>{mounted.current=false;};
  },[id,group,admin]);
  useEffect(()=>{if(review.length)focus.current?.focus();},[review]);
  async function inspect(addresses:string[],approve:boolean){
    const next=[];
    for(const address of addresses){
      if(!mounted.current)return;
      setStatus("Checking request "+(next.length+1)+" of "+addresses.length+"…");
      try{next.push(await reviewDecision(scope,address,approve));}
      catch(e){update(address,{message:"Could not prepare. Refresh requests."});throw e;}
    }
    setStatus("");setReview(next);
  }
  async function execute(){
    let completed=0;
    await executeQueue(review,async item=>{
      if(!mounted.current)throw new Error("Wallet changed.");
      setStatus("Review wallet prompt "+(completed+1)+" of "+review.length+" · "+item.address);
      return submitDecision(scope,item);
    },(address,result)=>{
      update(address,result);
      if(result.done){
        completed++;
        const item=review.find(x=>x.address===address)!;
        setRows(old=>item.approve?old?.map(r=>r.address===address?{...r,approved:true}:r):old?.filter(r=>r.address!==address));
      }
    });
    setStatus(completed+" of "+review.length+" confirmed."+(completed<review.length?" Queue stopped. Check the remaining requests.":""));
    setReview([]);
  }
  const locked=busy || blocked || !!review.length;
  const term=query.trim().toUpperCase();
  return <section id="requests" className="panel stack">
    <h2>Member requests</h2>
    {!rows && <p>Sign a free message to see your group’s requests. Approvals and rejections each require a separate transaction.</p>}
    <button disabled={busy || !!review.length} className={rows?"quiet":""} onClick={()=>void run(()=>load(true))}>{rows?"Refresh requests":"Sign in to load requests"}</button>
    <p role="status">{status}</p>
    {blocked && <p role="alert">A submitted decision needs verification. Refresh requests before signing again.</p>}
    {coverage && <CoverageNote coverage={coverage}/>}
    {rows && limited && <p role="alert">Partial list. Counts include only the wallets shown. Refresh or look up a wallet.</p>}
    {Object.entries(progress).map(([address,result])=><div key={address} className="review">
      <p className="address">{address}</p><p>{result.message}</p>
      {result.hash && <a href={"https://stellar.expert/explorer/testnet/tx/"+result.hash}>View transaction</a>}
    </div>)}
    {!!review.length && <div className="review stack" tabIndex={-1} ref={focus}>
      <h3>{review[0].approve?"Approve":"Reject"} {review.length} request{review.length>1?"s":""}?</h3>
      <p>Stellar Testnet · Each request needs a wallet signature. The queue pauses on failure.</p>
      <p className="address">Admin · {admin}<br/>Community · {group}</p>
      {review.map(item=><p key={item.address}><span className="address">{item.address}</span><br/>Maximum fee {item.fee} stroops</p>)}
      <button disabled={busy || closed} onClick={()=>void run(execute)}>Confirm & open wallet</button>
      <button className="quiet" disabled={busy} onClick={()=>setReview([])}>Cancel review</button>
    </div>}
    {rows && <>
      <label>Search by wallet<input type="search" value={query} onChange={e=>setQuery(e.target.value)}/></label>
      {StrKey.isValidEd25519PublicKey(term) && <button className="quiet" disabled={locked} onClick={()=>void run(async()=>{
        const member=await membership(id,term);
        if(!member || hex(member.community)!==group)throw new Error("No request for this community.");
        setRows([{address:term,approved:member.approved},...rows.filter(r=>r.address!==term)]);
      })}>Look up wallet on Testnet</button>}
      {!closed && !!selected.length && <button disabled={locked} onClick={()=>void run(()=>inspect(selected,true))}>Review selected ({selected.length})</button>}
      {[false,true].map(approved=>{
        const list=rows.filter(row=>row.approved===approved && row.address.includes(term));
        return <div className="stack" key={String(approved)}><h3>{approved?"Approved members":"Awaiting approval"} · {list.length}{limited?" shown":""}</h3>
          {!list.length && <p>{term?"No matching wallets.":"No records in the available history."}</p>}
          <ul className="list">{list.map(({address})=><li key={address}>
            {approved || closed?<p className="address">{address}</p>:<>
              <label className="request address"><input type="checkbox" disabled={locked} checked={selected.includes(address)}
                onChange={e=>setSelected(e.target.checked?[...selected,address]:selected.filter(a=>a!==address))}/>{address}</label>
              <div className="actions"><button disabled={locked} onClick={()=>void run(()=>inspect([address],true))}>Approve</button>
                <button className="quiet" disabled={locked} onClick={()=>void run(()=>inspect([address],false))}>Reject</button></div>
            </>}
          </li>)}</ul>
        </div>;
      })}
      <p>Older requests may be missing. Enter a full wallet address to check the ledger.</p>
    </>}
  </section>;
}
