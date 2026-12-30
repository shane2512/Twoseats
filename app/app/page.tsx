import Link from "next/link";

export default function Home() {
  return <main>
    <section className="hero"><p className="lead">A little easier to meet someone new</p>
      <h1>Two communities.<br />One first conversation.</h1>
      <p>Meet someone from another community over an experience sponsored by your event organizer.</p>
      <div className="actions"><Link className="button" href="/events">Find an event</Link><Link className="secondary" href="/events/new">Create an event</Link></div>
    </section>
    <section className="steps"><h2>Make a little room for connection</h2>
      <ol><li><strong>Join your community.</strong> Find your event and ask your community to approve your participation.</li>
      <li><strong>Choose to meet.</strong> Discover people from another group and accept an introduction when you are comfortable.</li>
      <li><strong>Share an experience.</strong> Once you both agree, use your sponsored voucher with the event vendor.</li></ol>
    </section>
    <p>This is a Testnet application. Booking consent does not verify attendance or delivery.</p>
  </main>;
}
