// One scheduler per server process. A timed-out read holds its slot until it settles.
export class DiscoveryBusy extends Error { readonly name="DiscoveryBusy"; }
let active=0;
const waiting:Array<()=>void>=[];
async function run<T>(work:()=>Promise<T>,end:number) {
  if(active>=6){
    if(waiting.length>=36)throw new DiscoveryBusy();
    await new Promise<void>(resolve=>waiting.push(resolve));
  }else active++;
  try{
    if(Date.now()>=end)throw new DiscoveryBusy();
    return await work();
  }finally{
    const next=waiting.shift();
    if(next)next();else active--;
  }
}

export async function deadline<T>(task:Promise<T>,end:number){
  let timer:ReturnType<typeof setTimeout>|undefined;
  try{
    return await Promise.race([task,new Promise<never>((_,reject)=>{
      timer=setTimeout(()=>reject(new DiscoveryBusy()),Math.max(0,end-Date.now()));
    })]);
  }finally{clearTimeout(timer);}
}

export class Discovery {
  private cache=new Map<string,{until:number,value:unknown}>();
  private pending=new Map<string,Promise<unknown>>();
  private pages=new Map<string,Promise<unknown>>();

  async page<T>(key:string,work:(end:number)=>Promise<T>){
    const end=Date.now()+8000;
    const pending=this.pages.get(key);
    if(pending)return deadline(pending as Promise<T>,end);
    if(this.pages.size>=8)throw new DiscoveryBusy();
    const job=work(end).finally(()=>this.pages.delete(key));
    this.pages.set(key,job);
    return deadline(job,end);
  }

  read<T>(key:string,work:()=>Promise<T>,end:number,cache=false):Promise<T>{
    if(!cache)return deadline(run(work,end),end);
    const saved=this.cache.get(key);
    if(saved && saved.until>Date.now())return Promise.resolve(saved.value as T);
    const pending=this.pending.get(key);
    if(pending)return deadline(pending as Promise<T>,end);
    const task=run(work,end).then(value=>{
      if(this.cache.size>=2048)this.cache.delete(this.cache.keys().next().value!);
      this.cache.set(key,{value,until:Date.now()+4000});
      return value;
    }).finally(()=>this.pending.delete(key));
    this.pending.set(key,task);
    return deadline(task,end);
  }
}
