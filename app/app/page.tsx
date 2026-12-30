import "@fontsource-variable/dm-sans";
import "./landing/home.css";
import { Arrow, Mark, Posters, Wordmark } from "./landing/art";
import Controls from "./landing/controls";
import Motion from "./landing/motion";

export const metadata = {
  title:"TwoSeats | Meet someone at your event",
  icons:{icon:"/twoseats.svg"},
};

const roles = [
  ["Organizers","Sponsor a shared experience."],
  ["Communities","Approve your members."],
  ["Attendees","Choose who to meet."],
  ["Vendors","Redeem each voucher once."],
];

const steps = [
  ["Join your community.","Find your event and request approval from your group. Add a few interests and opt in when you’re ready."],
  ["Invite someone new.","Find a shared interest with someone from another community. Send an invitation or pass. It’s up to you."],
  ["Share a coffee.","Once you both say yes, you unlock one sponsored voucher. Meet at the event and show it to the vendor."],
];

function Action({href,children,primary=false}:{href:string;children:string;primary?:boolean}){
  return <a className={primary?"pill hot":"pill"} href={href}><span><Arrow/></span>{children}</a>;
}

export default function Home(){
  return <main className="ts-home" id="top">
    <Controls/>
    <div className="opening">
      <section className="intro">
        <div className="hero-art" aria-hidden="true"><canvas/></div>
        <h1>Two communities.<br/><span>One first<br/>conversation.</span></h1>
        <div className="offer">
          <p>Sponsored by your event</p>
          <div>2 seats <span>/ 1 voucher</span></div>
          <div className="buttons"><Action href="/events" primary>Find an event</Action><Action href="/events/new">Create an event</Action></div>
        </div>
        <Wordmark/>
      </section>
      <section className="roles" aria-label="Who takes part">
        <div className="welcome">
          <div className="faces" aria-hidden="true"><i/><i/></div>
          <h2>New here? <span>So is someone else.</span></h2>
          <p>Meet someone outside your usual circle over a coffee. Your organizer covers the voucher. You decide whether to meet.</p>
          <Action href="/events#event-id">Join by code</Action>
        </div>
        {roles.map(([role,detail],i)=><div className="role" key={role}>
          <div><h3>{role}</h3><p>{detail}</p><small>0{i+1}.</small></div>
          <div className="matrix" aria-hidden="true">{Array.from({length:11},(_,n)=><i key={n} style={{animationDelay:-n*.17+"s"}}/>)}</div>
        </div>)}
      </section>
    </div>
    <section className="journey" aria-label="How it works">
      <div className="stage">
        <div className="shade"/>
        <canvas className="pathway" aria-hidden="true"/>
        <div className="chapters">
          <h2 className="chapter">One introduction.<br/><span>Three simple steps.</span></h2>
          {steps.map(([title,body],i)=><div className="chapter" key={title}>
            <small>Step 0{i+1}</small><h3>{title}</h3><p>{body}</p>
          </div>)}
          <p className="chapter closing">{"The first coffee is sponsored. Where the conversation goes is up to you.".split(" ").map((word,i)=><span key={i}>{word} </span>)}</p>
        </div>
        <div className="daylight">
          <h2>Need an opener?<br/>Try <em>one of these.</em></h2>
          <Posters/>
          <div className="destination">
            <Mark/><h2>Who will you meet?</h2>
            <Action href="/events" primary>Find an event</Action>
            <a href="/events/new">Create an event</a>
            <p>Stellar Testnet · Network fees may apply.<br/>Test XLM has no cash value.</p>
          </div>
        </div>
      </div>
    </section>
    <div className="pointer" aria-hidden="true"/>
    <Motion/>
  </main>;
}
