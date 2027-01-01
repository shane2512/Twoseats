import {Action,Screen} from "../components/screen";

export default function Help(){
  return <Screen title="How can we help?" label="TwoSeats guide" back={["/events","Events"]} art={1}
    lead="Start with your role. You can browse events and check receipts without connecting a wallet.">
    <div className="split">
      <section className="panel stack">
        <h2>At the event</h2>
        <div>
          <details open><summary>I’m attending</summary>
            <p>Open the invite from your community or choose a group at the event. Connect your wallet and request to join. Approval opens Find a seat, where you can opt in or skip networking.</p>
            <p>Find a seat to meet someone from another group. Share the invitation link privately. You can decline or cancel a pending invitation. Both people must agree before funds are reserved.</p>
            <Action href="/events">Find an event</Action>
          </details>
          <details id="organizer"><summary>I’m organizing</summary>
            <p>Create an event with a separate vendor wallet, a fixed price for two and an end time. Fund the event, share the link and review registrations from at least two communities. After expiry, open the dashboard to reclaim unused funds.</p>
            <Action quiet href="/events/new">Create an event</Action>
          </details>
          <details><summary>I run a community</summary>
            <p>Choose Create community on an open or upcoming event. Use one admin wallet per community, separate from the organizer, vendor and attendees.</p>
            <Action quiet href="/events#communities">Choose an event</Action>
            <p>Register from the event page and share your review link with the organizer. After approval, share the invite link or QR. Select pending requests on your dashboard and review them together. Sign each decision separately. A wallet alone cannot verify someone’s identity.</p>
          </details>
          <details><summary>Can I leave a community?</summary>
            <p>Only the admin can reject a pending request. Once approved, your membership stays on Testnet for that event. In My Communities, open your networking settings to leave matching. Existing invitations and vouchers stay valid under their original terms.</p>
            <Action quiet href="/profile?tab=communities">My Communities</Action>
          </details>
          <details><summary>I’m the vendor</summary>
            <p>Scan the voucher QR code using your camera, open the link or enter the voucher ID on the event page. Verify the amount and recipient before signing. Only the designated vendor can redeem it, once and before expiry.</p>
          </details>
          <details><summary>How do I opt out?</summary>
            <p>Open Find a seat, check your saved profile, clear the networking checkbox and save. To remove the profile, choose Delete profile. Public wallet records and previous consent transactions remain on the ledger.</p>
          </details>
        </div>
      </section>
      <aside className="panel stack" id="testnet">
        <span className="tag">Stellar Testnet</span>
        <h2>Wallet & fees</h2>
        <p>In Varial, select Testnet. On your phone choose Connect wallet → Mobile wallet → Open Varial. Verify the site and account before approving. Return to this tab to continue.</p>
        <p>If the app doesn’t open, copy the connection link and paste it into Varial’s QR scanner. On a computer, use Browser wallet for the extension or scan the Mobile wallet code with your phone. Never share pairing links, recovery phrases or private keys.</p>
        <p>Test XLM has no cash value. Use Friendbot in Stellar Lab to fund a Testnet account with its public address. Attendees pay no service price. Transactions can incur network fees.</p>
        <a href="https://developers.stellar.org/docs/networks/index">Stellar’s Testnet funding guide ↗</a>
        <h3 className="ruled">Waiting for confirmation?</h3>
        <p>Refresh the transaction status before retrying. Check the explorer link, network and wallet. A wallet signature alone does not confirm payment.</p>
        <Action quiet href="/events#event-id">Open by event ID</Action>
      </aside>
    </div>
  </Screen>;
}
