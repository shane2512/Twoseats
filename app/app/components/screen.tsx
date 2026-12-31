import type {ReactNode} from "react";
import {Arrow} from "../landing/art";

export function Action({href,children,quiet=false}:{href:string;children:ReactNode;quiet?:boolean}){
  return <a className={quiet?"button quiet":"button"} href={href}><span><Arrow/></span>{children}</a>;
}

export function Screen({title,label,lead,back,children,art=0}:{title:string;label:string;lead:string;back?:[string,string];children:ReactNode;art?:number}){
  return <main className="screen">
    <div className="mast">
      <div className="ribbon" aria-hidden="true">
        <svg viewBox="-250 -155 500 310" fill="none" stroke="currentColor" strokeWidth="2.4">
          {Array.from({length:52},(_,n)=><ellipse key={n}
            cx={Math.cos(n*.09+art)*66} cy={Math.sin(n*.1+art)*23}
            rx={118+30*Math.cos(n*.06)} ry={42+25*Math.sin(n*.07)}
            transform={"rotate("+(n*(1.6+art*.3)-45)+")"}/>)}
        </svg>
      </div>
      <div className="kicker">{back && <><a href={back[0]}>← {back[1]}</a><span>/</span></>}{label}</div>
      <h1>{title}</h1><p>{lead}</p>
    </div>
    {children}
  </main>;
}

export function Unavailable({title="Event unavailable",detail="Check the link or try reading Stellar Testnet again."}:{title?:string;detail?:string}){
  return <Screen title={title} lead={detail} label="Stellar Testnet">
    <div className="actions"><Action href="/events">Find an event</Action><Action quiet href="/help">Get help</Action></div>
  </Screen>;
}
