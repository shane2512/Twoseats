[![TwoSeats — two workshop attendees with a shared coffee voucher. Play the three-minute pitch.](docs/images/cover.jpg)](https://youtu.be/reY_Gy3ZXXk)

# TwoSeats

**A sponsored coffee for two people who might otherwise never meet.**

At a workshop, Maya spots a prototype across the room. Arjun would love to show someone how it works. By the time the break starts, they’re each surrounded by friends. Neither gets to say hello.

TwoSeats gives them a low-pressure way to say hello. They can discover a shared interest, choose each other and unlock one coffee voucher for two. A sponsor funds the experience. The café redeems the voucher once on **Stellar Testnet**.

[Open TwoSeats](https://twoseats.shinc.tech) · [Watch the pitch](https://youtu.be/reY_Gy3ZXXk) · [Jump to the live demo](https://youtu.be/reY_Gy3ZXXk?t=46) · [Read the walkthrough](DEMO_RUNBOOK.md) · [Check the public receipt](https://twoseats.shinc.tech/events/e6b5ab339e6d95a6a76e2e26884dada8eafbf532d1458d8e9b3d4bf2c7d14c72/receipts/b2011775029894876f05cb356181c99acfebf1b2a405c97406a8ad007113f3de)

> **Stellar Hacks · Full Orbit**
>
> The recorded event used six distinct Testnet accounts. One vendor received **20 test XLM**. Test XLM has no cash value. No wallet is needed to inspect the result.

## Start here

| I want to… | What I need | Where to go |
| --- | --- | --- |
| See a Testnet payment | A browser, no wallet | [Receipt](https://twoseats-shane2512.vercel.app/events/e6b5ab339e6d95a6a76e2e26884dada8eafbf532d1458d8e9b3d4bf2c7d14c72/receipts/b2011775029894876f05cb356181c99acfebf1b2a405c97406a8ad007113f3de) → [Stellar Expert](https://stellar.expert/explorer/testnet/tx/648bd7a709b96ffa175600d88117cc70257978f69a6d7d911cbb4aee8a009a62) |
| Verify all 14 signed calls independently | Git, Node and npm, no wallet | [Terminal verification](#verify-from-a-terminal) |
| Run a new event on the website | Six funded Testnet accounts | [Step-by-step guide](#test-the-website) or [standalone checklist](DEMO_RUNBOOK.md) |
| Inspect the contract and its failure cases | Rust and Stellar CLI | [Contract details](#contract-and-transaction-evidence) · [Build and tests](#build-and-test-the-contract) |
| Run the app from a clone | Node, npm and a writable local directory | [Local setup](#run-locally) |
| Run a fresh contract scenario from PowerShell | Six disposable CLI accounts and permission to sign | [Optional live run](#optional-live-cli-run) |

[How it works](#how-it-works) · [Architecture](#architecture) · [Troubleshooting](#troubleshooting) · [Roadmap](#roadmap)

## The problem

A conference badge tells you who someone is. It rarely tells you whether they want to talk, what you have in common or how to start. Attendees risk an awkward approach. Community leads want to introduce members without sharing a contact list. Sponsors and vendors need an agreed way to pay for a shared experience and account for unused funds.

## How it works

![An organizer funds the event. Two admins approve members from different communities. Attendee A invites, attendee B accepts, and the vendor redeems their shared voucher once.](docs/images/user-flow.jpg)

1. **An organizer sets the terms.** One event has a designated vendor, an opening time, an expiry and a fixed price for two. The organizer deposits the budget into escrow.
2. **Communities vouch for membership.** The organizer approves each group. Each admin reviews requests for their own group.
3. **People choose whether to be discovered.** Approved members opt in, share interests and can skip a suggestion. A signed proposal records the sender’s consent. The recipient can accept or decline. The sender can cancel a pending invitation.
4. **Acceptance reserves one voucher.** The contract checks both memberships, different communities, eligibility, time and budget. Acceptance consumes both attendees’ eligibility for this event. The accepted pair ID becomes the voucher ID.
5. **The vendor redeems once.** A QR code opens the voucher. Only the designated vendor can authorize payment before expiry. After expiry, the organizer can reclaim available funds and unredeemed reservations.

### Why Stellar

The participants can independently check the same record of consent, reservation and payment. The [Soroban contract](contract-v2/src/lib.rs) enforces who can act and when, and moves native test XLM. The web server handles discovery. A server-side profile change cannot issue a voucher or release escrow.

There is one shared contract record per accepted pair. The split ticket in the film illustrates two decisions. No half-tokens are issued. Account signatures establish authorization. They cannot prove a real-world identity, physical attendance, delivery or the quality of a conversation.

## Contract and transaction evidence

| Stellar Testnet deployment | Value |
| --- | --- |
| [TwoSeats v2 on Stellar Expert](https://stellar.expert/explorer/testnet/contract/CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV) | `CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV` |
| Native XLM asset contract | `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC` |
| Deployed Wasm SHA-256 | `7056ae08e79c14a62a8baa9fb207d565588faa0fab43f8d3f5139f32b3724640` |
| Network passphrase | `Test SDF Network ; September 2015` |
| RPC endpoint | `https://soroban-testnet.stellar.org` |
| Sources | [Contract](contract-v2/src/lib.rs) · [Generated client](app/lib/stellar/v2/client.ts) · [Network and executable checks](app/lib/stellar/v2-client.ts) |

### Tech Conference ’27 · 1 January 2027

Open the [receipt](https://twoseats-shane2512.vercel.app/events/e6b5ab339e6d95a6a76e2e26884dada8eafbf532d1458d8e9b3d4bf2c7d14c72/receipts/b2011775029894876f05cb356181c99acfebf1b2a405c97406a8ad007113f3de) without connecting a wallet. Look for **Redeemed**, **Vendor paid** and **20.0000000 test XLM**. Compare the event, voucher, recipient and the two transaction links. Refresh and confirm the same result.

| Ledger | What happened | Signed Testnet transaction |
| ---: | --- | --- |
| 6552113 | Organizer created the [event](https://twoseats-shane2512.vercel.app/events/e6b5ab339e6d95a6a76e2e26884dada8eafbf532d1458d8e9b3d4bf2c7d14c72) | [`56d0ce5f84dd…`](https://stellar.expert/explorer/testnet/tx/56d0ce5f84dda7c36741602d7342f01ac22b828ab538b6723b2e7f0ce7ce71b0) |
| 6552129 | Organizer deposited 20 test XLM | [`eb2072c42b08…`](https://stellar.expert/explorer/testnet/tx/eb2072c42b081baea3461bd17403a240ee523d28d67e9852d8e8f37d313a9009) |
| 6552775–6553056 | Alpha registered, gained approval and admitted A | [Register](https://stellar.expert/explorer/testnet/tx/8259c9826e470a18a61f0b0211b5b52d256d36130b739df58ce1f97f5944e594) · [Approve group](https://stellar.expert/explorer/testnet/tx/1f39f172e9fcea559d1a235e938f2e8ba8a04ab054582e7a7b1f55d03800bade) · [Join](https://stellar.expert/explorer/testnet/tx/c5a167afe54a79963556efd3afe0cf38e72ce056e0d284ce972037d99cd68157) · [Approve member](https://stellar.expert/explorer/testnet/tx/fe4141df1aa4c0a28e724108a7b09f9ab4a803a80f1ad9ca472353861ae287cf) |
| 6553073–6553136 | Beta registered, gained approval and admitted B | [Register](https://stellar.expert/explorer/testnet/tx/f0f2d89e2abe4ce1c74bb89f94d95484e8ebbfee5e417bd2f2e67005be440276) · [Approve group](https://stellar.expert/explorer/testnet/tx/62e9742fc073a2c93a4655086b61324c94ed4883c19e18d39eb59b73a0b4ee2b) · [Join](https://stellar.expert/explorer/testnet/tx/46853244b98996cedfa193b5f906371d09458bbd9d70a4c11b180d85a591dbb6) · [Approve member](https://stellar.expert/explorer/testnet/tx/fa999512de1eff31994860649a95cc1e5059db5befc6e3d4138c687cb38f9078) |
| 6553487 | B sent the opposite invitation. It remained pending at audit time | [`62d592f619ae…`](https://stellar.expert/explorer/testnet/tx/62d592f619ae726c7495e614e9e80142083a6ff7c10974037d65ae666ec2d1ab) |
| 6553488 | A proposed the pair that later settled | [`5d446f9b…`](https://stellar.expert/explorer/testnet/tx/5d446f9b967a4343819ab0b53a2eb8b234f344646dcab7bb5c1ead46fc3a1b0b) |
| 6553549 | B accepted A’s invitation and reserved 20 test XLM | [`b9d229d8ed6e…`](https://stellar.expert/explorer/testnet/tx/b9d229d8ed6ecb1fe8f2a454a85ceeb2cd84aac8d4d07a6a8ca7a4d3f317f95f) |
| 6553606 | Vendor redeemed the voucher | [`648bd7a709b9…`](https://stellar.expert/explorer/testnet/tx/648bd7a709b96ffa175600d88117cc70257978f69a6d7d911cbb4aee8a009a62) |

```text
Event     e6b5ab339e6d95a6a76e2e26884dada8eafbf532d1458d8e9b3d4bf2c7d14c72
Voucher   b2011775029894876f05cb356181c99acfebf1b2a405c97406a8ad007113f3de
Payment   648bd7a709b96ffa175600d88117cc70257978f69a6d7d911cbb4aee8a009a62
```

**Check the math.** The vendor’s operation balance rose from 99,981,303,793 to 100,181,303,793 stroops. The difference was 200,000,000 stroops, exactly 20 test XLM. The vendor paid a separate 10,775-stroop network fee, so the net increase was 19.9989225 test XLM. The event had zero available, reserved or refunded after payment.

[All signers, fees and timestamps](docs/demo-transactions.md) · [Machine-readable evidence](evidence/tech-conference-27.json) · [Read-only verifier](app/tests/verify-demo.mjs)

**Can the vendor redeem before acceptance or get paid twice?** At ledger 6556072, unsigned redemption simulations against the pending reverse invitation and the spent voucher both failed with `State` (10). No transaction was submitted in either simulation. Expiry may be checked first on a later run. The [contract tests](contract-v2/src/tests.rs) also exercise competing pairs, wrong signers and rollback.

**What if nobody redeems?** A [different expired event](https://twoseats-shane2512.vercel.app/events/a1a28b673ce944bd31fcf1c98952cf663b1192e2e0b8c75845b224074b0dcf5b) [returned 3 test XLM](https://stellar.expert/explorer/testnet/tx/08559dd6427b1ecca7a21dbb1a10e4094e72ac7dc3f11434fa9a8eff3ace1bf7) to its original organizer. Their balance went from 9,890.9476184 to 9,893.9467561 test XLM after a 0.0008623 fee. The conference voucher had no remainder.

<details>
<summary>Earlier independent checks and historical evidence</summary>

- [Varial browser signature](https://stellar.expert/explorer/testnet/tx/04cf2696e0dd3ae3456771a675c5437fc91d4736fbbb4ace046930cf897005b5) and [unfunded app event creation](https://stellar.expert/explorer/testnet/tx/c2ea6f7fc2013dc29215d31f35beb2a18e2758c83eac3c397da295996d07ea64).
- [Six-wallet laptop receipt](https://twoseats-shane2512.vercel.app/events/67383e8376ebe84cb10ca1af4a59f4436d4bf94a208f72aaa981f18e51bd9924/receipts/cc4e0238ec2cae975907146688843b9c2fbed79b2b2d12a708bac5186b1904be) and [1 test XLM payout](https://stellar.expert/explorer/testnet/tx/92e6cb000da38cb8a10c55de1a9a1eaba339d6bebaf71cd328a20990c9c60939).
- Earlier CLI settlement for event `c1233470d57177e0aee5c30df41c6c535aa7a25731d21bd3598eb6baaa309a5f` and voucher `0455200a3ad82222686be4d43cc4eb45cf4e8748122441ac073793e241033940`. [1 paid](https://stellar.expert/explorer/testnet/tx/0a369ca2cbb10917c89ad2d584e6efdbc5c80c4ee0f9cb5c207cda9522a47235), [2 reclaimed](https://stellar.expert/explorer/testnet/tx/0f2bcaa9a5c51537e7dc1850ba351f22019a0717d790f1b37177a3b0ba92f448) and [3 reclaimed from a separate event](https://stellar.expert/explorer/testnet/tx/7d3bfbd43bd20ab7f6a2d1f4d44d936990024b528b10d834eac81736d73f9a56), all in test XLM.
- [Onboarding checks](docs/phase5-onboarding-report.md), [vendor payment](https://stellar.expert/explorer/testnet/tx/d6abcabf2719ebc23bb5298c1bf224ab43bbd61fee4470ba199c1e9cd294254d), [expiry refund](https://stellar.expert/explorer/testnet/tx/233228ee77e5098000a7635f043a11cc1ed93a0b3ba0076bf5d3d040b8f34bfa) and [nine calls for an unfunded membership check](evidence/phase7-members.jsonl).
- The [escrow audit](docs/demo-transactions.md#balance-reconciliation) found 19 events in recent history and zero outstanding or held at ledgers 6555973–6555975. This superseded the earlier 20 test XLM funded snapshot. Discovery is bounded by RPC retention.

</details>

## Test the website

Use the [public Testnet app](https://twoseats-shane2512.vercel.app) for a shared run. There is no hosting login. Start a **fresh event** to get empty communities and memberships. The recorded example is already spent. For a checklist to keep open beside the app, use [DEMO_RUNBOOK.md](DEMO_RUNBOOK.md).

### Six wallets, four kinds of role

Create six distinct disposable Stellar accounts in Varial. Select **Testnet** and fund each public `G…` address with [Friendbot in Stellar Lab](https://lab.stellar.org/account/fund). Even attendees need test XLM for network fees. [Stellar network guide](https://developers.stellar.org/docs/networks)

| Account | What this person does | What they pass on |
| --- | --- | --- |
| Organizer | Creates and funds the event, approves both groups, reclaims leftovers | Event link to admins |
| Admin A | Registers Alpha and approves attendee A | Alpha membership link or QR |
| Admin B | Registers Beta and approves attendee B | Beta membership link or QR |
| Attendee A | Joins Alpha, opts in and invites B | Pair link to B |
| Attendee B | Joins Beta, opts in and accepts A’s invitation | Shared voucher link or QR to vendor |
| Vendor | Gives the organizer a public address before setup and redeems after acceptance | Receipt link |

One laptop works for a functional walkthrough. Use separate browser profiles, or **Profile → Wallet options → Disconnect**, change the selected wallet, reconnect and check the full address before every role change. Distinct addresses alone cannot demonstrate six people or six devices.

- **Desktop** — Choose **Connect wallet → Browser wallet** with the Varial extension enabled.
- **Mobile** — Open the HTTPS site in Chrome. Choose **Connect wallet → Mobile wallet → Open Varial**. Select one Testnet account. Return to the original tab after approval. From a second device, scan the connection QR. If the app does not open, paste **Copy connection link** into Varial’s scanner privately. [Varial connection help](https://help.varialwallet.com/article/y848tzczm2-how-do-i-connect-to-dapps)
- **Prompts** — Connecting grants wallet access. A free sign-in message establishes a session for this account and site. A contract transaction changes ledger state and can charge a fee. These can appear separately. If connecting only opened the chooser, return to the action. Check the origin, Testnet, address, recipient, amount and fee before signing. Decline unexpected requests. Never share keys, seed phrases or pairing links.

### Walk through one new payout

Use **1 test XLM** for this exercise. The recorded event used 20. Follow the roles in order and wait for confirmation at each step.

1. **Organizer · Create.** Open [Create event](https://twoseats-shane2512.vercel.app/events/new). Enter `Coffee at the workshop` and `One coffee each for two attendees.` Choose local start time a few minutes ago and an end about two hours from now. Enter the vendor’s public address. Set **Price per voucher in test XLM** to `1` for both people together. Select **Review event**, sign the login message, check the terms and choose **Sign and create event**. Save the event link and ID.
2. **Organizer · Fund.** Select **Fund your event** or **Fund event**. Enter `1`, choose **Review deposit → Sign and submit**. Refresh **Manage event** and verify 1 available. Share the event URL with the admins. Sending XLM directly to a contract address does not fund an event.
3. **Admin A and admin B · Register separately.** Open the event → **Create community**. A enters `Alpha` and B enters `Beta`. Review the fee, select **Register community**, approve the metadata sign-in and transaction as prompted. Save the resulting community dashboards. Each admin sends **Copy review link** to the organizer.
4. **Organizer · Approve each community.** Open the two review links or **Manage event → Review communities → Inspect registration**. Check the admin and community ID. Select **Approve community** and confirm separately for each. Admins refresh their dashboards. Share **Copy invite link** or the approved QR with the correct attendee. **Copy registration link** is for new admins.
5. **Attendees · Request membership.** A opens Alpha’s link, B opens Beta’s. Confirm the event, group and account, then **Request to join** and sign. Look for **Waiting for community approval**. Keep the tab open or reopen the same link.
6. **Admins · Check the members.** Each admin opens **Member requests → Sign in to load requests**. Check the applicant’s address → **Approve → Confirm & open wallet**. Confirm the row under **Approved members**. For multiple requests, **Review selected** groups the review. Each decision still needs its own signature. Refresh after an interrupted queue before resuming.
7. **Both attendees · Opt in.** After approval the join tab checks about every 15 seconds and opens **Find a seat**. Alternatively choose **Refresh status**. Select **Sign in to find people**. Use different display names and a shared interest such as `coffee, design`. Tick **I want to see suggestions and be discoverable** → **Save & find people**. Once both have saved, **Refresh suggestions**.
8. **A · Send one invitation.** Select B’s suggestion → **Review invitation → Sign and submit**. Send **Copy invitation link** to B. Pause and check the organizer dashboard. The proposal is pending and reserves nothing. A can cancel and B can decline. Neither needs to send a second proposal.
9. **B · Accept the existing invitation.** Open A’s link or **Profile → Incoming invitations**. Verify the pair and cutoff. Choose **Review acceptance → Sign and submit**. Both attendees open **Open shared voucher** and compare the voucher ID. One test XLM is reserved. The vendor has received nothing yet.
10. **Vendor · Redeem.** Scan the voucher QR or ask an attendee to select **Copy vendor link** and send you the link. You can also enter the voucher ID on the event page and select **Check voucher → Open vendor redemption**. Confirm the experience with both attendees, note the vendor balance and verify the recipient, price and expiry. Choose **Review redemption → Sign and submit** once.
11. **Anyone · Verify.** Open **View receipt → Copy receipt link** in a fresh tab. Refresh and compare the voucher ID, vendor, **Redeemed**, **Vendor paid** and **1.0000000 test XLM**. Check the explorer transaction. With no other vendor activity, the balance increase plus the network fee equals 10,000,000 stroops. Reopening redemption should offer no second payout.

| Organizer dashboard, in test XLM | Available | Reserved | Paid | Refunded |
| --- | ---: | ---: | ---: | ---: |
| Created | 0 | 0 | 0 | 0 |
| Funded, including while the invitation is pending | 1 | 0 | 0 | 0 |
| Accepted | 0 | 1 | 0 | 0 |
| Redeemed | 0 | 0 | 1 | 0 |
| Alternative ending if unused and reclaimed after expiry | 0 | 0 | 0 | 1 |

The accounting rule is `funded = available + reserved + paid + refunded`. Fees are separate. A single-invitation run takes **13 successful contract transactions**. Connection and sign-in prompts vary by session.

### Verify refusal, expiry and recovery

- **Refusal** — While pending, B can choose **Review decline** or A can choose **Review cancellation**. Check that nothing was reserved. Start a new invitation if both wish to try again. Declining a wallet prompt simply withholds that signature.
- **Refund** — Use a second event, deposit 1 and leave it unused. Once the ledger passes the cutoff, the original organizer chooses **Manage event → Check refund → Review refund → Sign and submit**. Verify the refund and reload the dashboard. Both unused funds and expired reservations return to the organizer. Paid amounts stay paid.
- **Recovery** — Use the profile icon for **My Events**, invitations, vouchers and communities. If a submission is interrupted, reconnect the original wallet in the same browser and choose **Check saved transactions** in wallet options. Keep the original hash and browser storage. A matching balance or an existing voucher cannot establish that a particular transaction succeeded. If the outcome is uncertain, stop and [verify the original transaction](docs/post-submission-hardening-report.md#phases-3-and-4--recovery-and-wallet-isolation) before signing again.
- **Privacy** — Use an alias. Leave contact details out of public names, descriptions and interests. **Save & leave matching** stops discovery. **Delete profile** removes the profile. Neither erases signed records or cancels invitations and vouchers. An admin can reject a pending request. Approved membership cannot be removed or changed within that event.

## Architecture

![Web app with Next.js, React, TypeScript and Vercel. Node.js and PostgreSQL on Render handle sessions and profiles. WalletConnect, Rust and Stellar handle signing and settlement.](docs/images/tech-stack.jpg)

| Layer | Implementation and responsibility |
| --- | --- |
| [Web screens](app/app/events) | Next.js App Router, React and TypeScript. GSAP, Lenis and DM Sans for motion and typography. The app generates QR codes for real links. |
| [Wallet](app/lib/stellar/wallet.ts) | Varial SDK on desktop and WalletConnect Universal Provider for mobile. Wallets sign messages and transactions. [Session challenges](app/lib/stellar/challenge.ts) bind the account, origin, Testnet, nonce and expiry. |
| [API](app/app/api) | Node.js route handlers verify sessions, serve public metadata and rank eligible opt-in members using [shared interests](app/lib/server/profiles.ts). Profiles and suggestions stay off-chain. |
| [Storage](app/lib/server/services.ts) | PostgreSQL on the public service, SQLite locally. The database is bound to the origin and contract. [Metadata hashes](app/lib/server/metadata-store.ts) connect off-chain names and terms to ledger records. |
| [Ledger](contract-v2) | Rust and Soroban SDK. The Stellar JavaScript SDK reads state, simulates calls and submits signed transactions. Addresses, approvals, consent, event accounting, redemption and reclaim are public. |
| [Hosting](app/next.config.mjs) | Vercel serves the frontend. Same-origin `/api/*` requests are forwarded to the [Render API](https://twoseats-api-shane2512.onrender.com/api/health). Both build from `app/`. |

The current contract lives in [contract-v2/](contract-v2). The earlier mentor-clinic [contract/](contract) has separate state and no role in these steps. See the [migration record](MIGRATION_REPORT.md), [decisions](DECISIONS.md), [dependency versions](app/package.json) and [artwork credits](docs/images/README.md).

## Verify from a terminal

### Replay the demo without signing

Use Git, **Node.js 26.12.1** and **npm 11.11.0** as pinned in [app/package.json](app/package.json). Use `npm.cmd` instead of `npm` in Windows PowerShell if script execution is restricted. Run commands from the repository root and stop on a nonzero exit. No wallet, private key, database, environment file, Rust toolchain or running server is needed for this first check.

```sh
git clone https://github.com/shane2512/Twoseats.git
cd Twoseats
node --version
npm --version
npm --prefix app ci
npm --prefix app run test:unit
node app/tests/deployment-live.cjs
node app/tests/verify-demo.mjs
```

1. **Compile and test.** `test:unit` builds the modules in `app/.test-build` that the verification scripts import. Rerun it after changing source. Its isolated tests do not establish a live payment.
2. **Check the deployment.** [deployment-live.cjs](app/tests/deployment-live.cjs) checks the actual Testnet executable and verifies that a deliberately incorrect hash fails.
3. **Read the ledger.** [verify-demo.mjs](app/tests/verify-demo.mjs) reads the [public manifest](evidence/tech-conference-27.json). It checks contract state, six distinct sources, signatures, hashes, fees, call arguments, returned IDs and the operation balance changes across all 14 calls. It submits nothing.
4. **Check the later regression separately.** Run `node app/tests/verify-hardening.mjs` to verify the [38 additional Testnet records](evidence/post-submission-hardening.json), including a failed wrong-admin transaction, a 1 test XLM payout and a 3 test XLM refund. See the [hardening report](docs/post-submission-hardening-report.md) for the measured discovery results and coverage limits.

An exit code of zero and these lines among the output indicate a successful replay. The `n` suffix denotes a JavaScript BigInt in stroops.

```text
Reverse proposal Pending paid 200000000n reserved 0n
Operation balances after fee 100006311740n 99806311740n fee 8943
Operation balances after fee 99981303793n 100181303793n fee 10775
6553606 2027-01-01T08:21:33.000Z redeem vendor
```

### Verify refunds and negative cases

Create `app/.env.local` with the two public deployment lines below. For an existing installation, check the existing values and preserve the other settings. Never replace an existing database or environment file for this check.

```dotenv
NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID=CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV
NEXT_PUBLIC_TWOSEATS_V2_WASM_HASH=7056ae08e79c14a62a8baa9fb207d565588faa0fab43f8d3f5139f32b3724640
```

```sh
node --env-file=app/.env.local app/tests/verify-release.mjs
node --env-file=app/.env.local app/tests/verify-onboarding.mjs
```

- [Release verifier](app/tests/verify-release.mjs) checks ten signed transactions across an organizer refund and a separate unfunded event with two approved memberships.
- [Onboarding verifier](app/tests/verify-onboarding.mjs) checks 29 transaction outcomes, including a failed wrong-admin attempt, a paid voucher, an expired voucher, and separate partial-approval recovery records. It checks the saved payout and refund balances against fees and compares on-chain event totals.

These checks require outbound HTTPS to Stellar Testnet. RPC history, contract entries and Testnet deployments have finite lifetimes. A timeout, missing transaction or reset means that run is **unverified**. Keep the [historical report](docs/demo-transactions.md) separate from any fresh result. Never change the expected hash to make a failed deployment check pass.

## Run locally

Use the same clone and dependencies as above. For a new installation start from the root [.env.example](.env.example) or create `app/.env.local` directly. The complete minimal file for local desktop testing is below. Replace the database path with an **absolute path in an existing writable directory**. Put it outside tracked files. Use forward slashes on Windows.

```dotenv
NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID=CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV
NEXT_PUBLIC_TWOSEATS_V2_WASM_HASH=7056ae08e79c14a62a8baa9fb207d565588faa0fab43f8d3f5139f32b3724640
TWOSEATS_ORIGIN=http://127.0.0.1:3000
TWOSEATS_DB_PATH=D:/twoseats/.tools/twoseats-local.db
```

For a fresh clone, create `.tools` at the repository root and substitute its actual path above. For example, a Linux path could be `/home/alex/Twoseats/.tools/twoseats-local.db`. Leave `TWOSEATS_DATABASE_URL`, `TWOSEATS_BACKEND_URL` and the legacy `NEXT_PUBLIC_TWOSEATS_CONTRACT_ID` unset locally. Do not put wallet secrets in an environment file.

```sh
npm --prefix app run dev -- --hostname 127.0.0.1
```

Open [the local app](http://127.0.0.1:3000) and [local health](http://127.0.0.1:3000/api/health). Check `Testnet`, the v2 address and `http://127.0.0.1:3000`. Use that exact origin throughout. `localhost` is a different origin. Repeat the [website guide](#test-the-website) on that server if you want to sign new transactions. Local runs use the **real Testnet contract** and a separate local database. Public events may display IDs instead of names. Keep both attendees on the same app origin for discovery.

### App tests and production build

Stop the development server first. Run the following from the root.

```sh
npm --prefix app run lint
npm --prefix app run typecheck
npm --prefix app run test:unit
npm --prefix app run build
npm --prefix app run start -- --hostname 127.0.0.1 --port 3000
```

With Chrome installed and the production server running, open a second terminal at the repository root.

```sh
node app/tests/landing.mjs
node app/tests/profile.mjs
node app/tests/screens.mjs
node --env-file=app/.env.local app/tests/activity.mjs
```

The browser tests cover responsive layout, profile navigation, the wallet chooser and public routes. The activity check reads an earlier six-wallet walkthrough and indexes public records in the configured local database. These checks depend on the relevant records still being available. They do not sign. An expired event exercises closed registration and leaves open joining unverified. Add `--capture` to the landing or screens script only if you intend to update local screenshots.

### Hosting and mobile configuration

- **Custom domain** — The submitted Vercel links redirect to [twoseats.shinc.tech](https://twoseats.shinc.tech). For an existing deployment with a verified domain change, leave `TWOSEATS_ORIGIN` at the original database binding. On the API set `TWOSEATS_SITE_ORIGIN` to the one canonical HTTPS origin without a trailing slash. Confirm that health reports the canonical origin and allowlist it in WalletConnect. Fresh deployments can leave the override unset. Sign in again after a domain change. Browser storage stays on the previous domain, so reconcile pending hashes before repeating any transaction.
- **Sign-in relay** — Set the same `TWOSEATS_INGRESS_SECRET` in the private server settings of both services. Generate at least 32 random bytes and encode them as base64. Keep this value out of Git and browser variables. Vercel signs the challenge and verification requests for Render. Loopback development needs no shared secret.
- **Public frontend** — Configure the two public v2 values at build time, `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID` for your own allowlisted HTTPS origin and `TWOSEATS_BACKEND_URL` pointing to the Render HTTPS origin without a trailing slash. Keep database credentials off the frontend.
- **Render API** — Set the public v2 values, `TWOSEATS_ORIGIN` to the exact frontend HTTPS origin and `TWOSEATS_DATABASE_URL` to a private PostgreSQL connection string. Leave the SQLite and forwarding settings unset. Check [frontend health](https://twoseats-shane2512.vercel.app/api/health) and [API health](https://twoseats-api-shane2512.onrender.com/api/health).
- **Storage** — Configure exactly one storage backend on the API server. A different contract or origin requires a planned migration. The documented free PostgreSQL instance expires **30 January 2027 at 15:58 UTC**. Back it up privately and migrate before that deadline to preserve metadata and profiles. See [release operations](BUILD_REPORT.md) and [Render free limits](https://render.com/docs/free).
- **Devices** — A QR pointing at loopback works only on the same machine. Use the hosted site or an approved HTTPS deployment to test WalletConnect on a phone. Responsive browser tests cannot establish a phone handoff.

## Build and test the contract

Use [rustup](https://rustup.rs/), Rust 1.99.1, the `wasm32v1-none` target and [Stellar CLI 30.1.0](https://github.com/stellar/stellar-cli/releases/tag/v30.1.0) on `PATH`. The repository pins the [toolchain](rust-toolchain.toml) and [Soroban SDK](contract-v2/Cargo.toml). These commands compile and test locally. They do not deploy or sign.

**Windows PowerShell** uses the GNU host toolchain verified for this repository.

```powershell
rustup toolchain install 1.99.1-x86_64-pc-windows-gnu --profile minimal --target wasm32v1-none
$env:RUSTUP_TOOLCHAIN = '1.99.1-x86_64-pc-windows-gnu'
$env:CARGO_TARGET_DIR = "$PWD/.tools/v2-wasm-target"
stellar contract build --manifest-path contract-v2/Cargo.toml --locked
$env:TWOSEATS_V2_WASM = "$env:CARGO_TARGET_DIR/wasm32v1-none/release/twoseats_v2.wasm"
Get-FileHash $env:TWOSEATS_V2_WASM -Algorithm SHA256
$env:CARGO_TARGET_DIR = "$PWD/contract-v2/target"
cargo test --lib --locked --manifest-path contract-v2/Cargo.toml -j 3
$env:TWOSEATS_TEST_COMPILED = '1'
cargo test --lib --locked --manifest-path contract-v2/Cargo.toml -j 3
Remove-Item Env:TWOSEATS_TEST_COMPILED
```

<details>
<summary>Equivalent Bash commands for Linux or WSL</summary>

```bash
rustup toolchain install 1.99.1 --profile minimal --target wasm32v1-none
export RUSTUP_TOOLCHAIN=1.99.1
export CARGO_TARGET_DIR="$PWD/.tools/v2-wasm-target"
stellar contract build --manifest-path contract-v2/Cargo.toml --locked
export TWOSEATS_V2_WASM="$CARGO_TARGET_DIR/wasm32v1-none/release/twoseats_v2.wasm"
sha256sum "$TWOSEATS_V2_WASM"
export CARGO_TARGET_DIR="$PWD/contract-v2/target"
cargo test --lib --locked --manifest-path contract-v2/Cargo.toml -j 3
TWOSEATS_TEST_COMPILED=1 cargo test --lib --locked --manifest-path contract-v2/Cargo.toml -j 3
```

</details>

Compare the digest with the deployed Wasm above. The Windows build produced 23,040 bytes. Both passes ran **19 tests**. The first includes two compiled tests. The second exercises the shared cases against Wasm. The constructor’s wrong-network panic check stays native. Fixtures control time and authorization. See [contract tests](contract-v2/src/tests.rs) and [Wasm tests](contract-v2/src/wasm_tests.rs).

To focus on unilateral and duplicate redemption, run the following in PowerShell with the same Wasm path.

```powershell
$env:TWOSEATS_TEST_COMPILED = '1'
cargo test --lib --locked --manifest-path contract-v2/Cargo.toml acceptance_reserves_and_vendor_redeems_exactly_once
Remove-Item Env:TWOSEATS_TEST_COMPILED
```

## Optional live CLI run

<details>
<summary>Windows only · Signs new Testnet transactions using six disposable CLI accounts</summary>

**This section writes to Testnet.** The [live harness](app/tests/live-v2.cjs) signs automatically through Stellar CLI. Run it only if you control all six disposable accounts and intend to spend **4 test XLM in deposits plus transaction fees**. The first event pays 1 to the vendor. The second deposits 3 and expects a refund of 3 after expiry. An intentional wrong-admin transaction may consume a fee. The read-only checks above are sufficient to verify the recorded demo.

1. Use the repository root, complete the [terminal setup](#verify-from-a-terminal) and verify the deployment. The Windows harness invokes `.tools/stellar.exe` directly. Put the verified v30.1.0 executable there. Use a fresh private configuration directory outside Git and an OS credential store. Never use real accounts or import human wallet secrets.
2. Create six **new** aliases only if they do not already exist. The test harness retains older alias names. `provider` is the organizer, `club-a` and `club-b` are admins, `learner-a` and `learner-b` are attendees, and `vendor` redeems. Do not overwrite identities or fall back to plaintext storage.

```powershell
$cfg = Join-Path $HOME 'twoseats-judge-testnet'
if (Test-Path -LiteralPath $cfg) { throw 'Use a new private configuration directory.' }
New-Item -ItemType Directory -Path $cfg | Out-Null
$roles = 'provider','vendor','club-a','club-b','learner-a','learner-b'
foreach ($role in $roles) {
  $aliasName = "twoseats-proof-$role"
  ./.tools/stellar.exe keys generate $aliasName --secure-store --network testnet --fund --config-dir $cfg
  if ($LASTEXITCODE) { throw "Stop and inspect setup for $role" }
  ./.tools/stellar.exe keys address $aliasName --config-dir $cfg
  if ($LASTEXITCODE) { throw "Cannot read the public address for $role" }
}
```

3. Check that all six public addresses differ, each account is funded and no other process will transact with them. Review the harness before launching. Keep `--onboarding` in the command. Omitting it changes the deposit amounts and cleanup requirements.

```powershell
$contract = 'CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV'
node app/tests/deployment-live.cjs
if ($LASTEXITCODE) { throw 'Deployment check failed' }
node app/tests/live-v2.cjs $contract $cfg --onboarding
```

4. Save the event IDs, hashes, fee lines and pair IDs. Expect the first event to report `payout` of `10000000` stroops. The second event has a six-minute window. Leave the process running through `waitingForExpiry`. A successful run ends with `refund` of `30000000` and `outcome` of `PASS`. The harness also checks duplicate requests, admin rejection and reapplication, unilateral redemption, duplicate acceptance and redemption, early reclaim, expired redemption and duplicate reclaim. Simulations that reject before submission have no confirmed hash.
5. If interrupted, **do not restart blindly**. Inspect the original hashes on Stellar Expert and open each saved event ID in [Events](https://twoseats-shane2512.vercel.app/events#event-id). For a confirmed outstanding balance in your own test event, the same harness supports `--cleanup` with the exact event ID. It waits for expiry, checks the original organizer and signs a reclaim. Use it only for your own new event after checking the amount.

This exercises contract authorization and payment. It does not populate website profiles, test suggestions or prove that a person approved a browser prompt.

</details>

## Troubleshooting

| Symptom | What to check |
| --- | --- |
| Hosted app is slow | The API can wake after inactivity. Check [health](https://twoseats-shane2512.vercel.app/api/health) and retry the read. A slow response is no reason to sign again. |
| Sign-in is rate limited | Wait for the displayed countdown or retry interval. Avoid repeated requests, especially on shared Wi-Fi. |
| Incomplete history or suggestions | Retry the page. Use a saved invite, receipt or direct lookup if the history warning persists. Missing history can hide existing records. |
| Event or community absent | Check the **Open**, **Upcoming** and **Closed** filters. Paste the full 64-character [event ID](https://twoseats-shane2512.vercel.app/events#event-id) or reopen a saved invite. A fresh local database can show an ID instead of a name. |
| Registration fails | Use a distinct admin per community. Check the cutoff and use a single-line name of at most 80 characters. The organizer, vendor and attendees cannot register here. |
| No member row | Confirm the group and admin. Refresh requests or look up the attendee’s full public address. A duplicate request is unnecessary. |
| Stuck at sign-in | Return to the original tab, check Varial for a waiting message and confirm Testnet. If necessary disconnect and reconnect the same account. Verify the exact origin and device clock. |
| No suggestions | Confirm both people joined different approved groups at the same open event, opted in on the same site, and still have unused memberships. Refresh after both have saved. |
| No voucher or redemption button | Check the specific invitation, recipient, available funds and expiry. For payment use the designated vendor account. A spent or expired voucher cannot be redeemed. |
| No recent explorer link | Look up the saved transaction hash directly. History windows can expire even when the contract still has the receipt. See the [evidence table](#contract-and-transaction-evidence). |
| Missing `.test-build` files | Run `npm --prefix app run test:unit` from the root after installation. For storage errors check the absolute path, exact origin and one configured database. |

## Roadmap

These are proposed next steps from the [film’s closing sequence](https://youtu.be/reY_Gy3ZXXk?t=161). They are not adoption or launch claims.

| Stage | Next question to test |
| --- | --- |
| 01 · Campus pilots | Can two student communities run a workshop where first-time attendees feel comfortable opting in? |
| 02 · Easier wallet onboarding | Where do people get stuck between connecting, signing in and approving their first transaction? |
| 03 · More shared experiences | Which other fixed-price activities work for two people, such as a workshop table or a meal? |
| 04 · Organizers and vendors | What do hosts and vendors need to reconcile redemptions, remaining budgets and refunds at the end of an event? |
| 05 · Measure collaboration | With explicit permission, ask whether introductions led to follow-up conversations or joint projects. A redemption alone cannot answer that. |

## Verification limits

The [submitted video](https://youtu.be/reY_Gy3ZXXk) shows selected desktop and phone interactions. The second community registration, membership request gesture and recipient signing gesture are offscreen. Signed transactions establish the actions of the accounts. The [release audit](docs/phase7-audit.md) tracks outstanding independent-device, mobile handoff and wallet rejection checks. An uninterrupted six-person session has not been independently verified.

[Full build history](BUILD_REPORT.md) · [Demo evidence](docs/demo-transactions.md) · [Onboarding report](docs/phase5-onboarding-report.md) · [Help and privacy](https://twoseats-shane2512.vercel.app/help)
