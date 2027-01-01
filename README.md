# TwoSeats

TwoSeats is a Testnet event networking application. Two attendees from different approved communities can consent to a sponsored experience, which the designated vendor redeems once. The organizer can reclaim remaining funds after expiry.

The contract verifies authorization and transfers; it does not prove attendance or experience quality. Use Stellar Testnet only. Keep contact details private.

## Tech Conference ’27 demo

[Watch the three-minute pitch](https://youtu.be/reY_Gy3ZXXk) · [Open the public receipt](https://twoseats-shane2512.vercel.app/events/e6b5ab339e6d95a6a76e2e26884dada8eafbf532d1458d8e9b3d4bf2c7d14c72/receipts/b2011775029894876f05cb356181c99acfebf1b2a405c97406a8ad007113f3de) · [Verify the payout](https://stellar.expert/explorer/testnet/tx/648bd7a709b96ffa175600d88117cc70257978f69a6d7d911cbb4aee8a009a62) · [Demo runbook](DEMO_RUNBOOK.md)

On January 1, six Testnet accounts signed [14 verified transactions](docs/demo-transactions.md) across Alpha and Beta. One invitation was accepted, and the designated vendor received 20 test XLM before the network fee. The reverse proposal remained pending. After installing app dependencies, run `npm.cmd --prefix app run test:unit` then `node app/tests/verify-demo.mjs` while Testnet history remains available. Both checks work without a wallet.

## Public Testnet site

[Open TwoSeats](https://twoseats-shane2512.vercel.app) · [Find an event](https://twoseats-shane2512.vercel.app/events) · [Create an event](https://twoseats-shane2512.vercel.app/events/new) · [API health](https://twoseats-shane2512.vercel.app/api/health)

No hosting login is needed. To inspect an existing result without a wallet, open the [redeemed voucher receipt](https://twoseats-shane2512.vercel.app/events/67383e8376ebe84cb10ca1af4a59f4436d4bf94a208f72aaa981f18e51bd9924/receipts/cc4e0238ec2cae975907146688843b9c2fbed79b2b2d12a708bac5186b1904be) and compare the [vendor payout](https://stellar.expert/explorer/testnet/tx/92e6cb000da38cb8a10c55de1a9a1eaba339d6bebaf71cd328a20990c9c60939). The network fee is separate from the 1 test XLM voucher. Historical Testnet data may eventually expire.

Vercel and Render build the `app` directory from [GitHub main](https://github.com/shane2512/Twoseats). Vercel forwards `/api` to Render. Public metadata and authenticated profiles use a separate Postgres database. Render can take time to wake after inactivity. **This database expires on 30 January 2027 at 15:58 UTC.** Arrange a private backup and migrate before then to retain off-chain data. See [Render free limits](https://render.com/docs/free) and [release checks](BUILD_REPORT.md#phase-6-public-testnet-release).

## Testnet verification

On 1 January 2027, ledgers 6552250–6552252 showed 20 test XLM held against 20 outstanding across 19 recently discovered events. This supersedes the previous day's snapshot. The community navigation update left the active budget untouched.

The [Phase 7 audit](docs/phase7-audit.md) covers the current release, including the checks that still require people and a phone. The expired [event](https://twoseats-shane2512.vercel.app/events/a1a28b673ce944bd31fcf1c98952cf663b1192e2e0b8c75845b224074b0dcf5b) returned [3 test XLM](https://stellar.expert/explorer/testnet/tx/08559dd6427b1ecca7a21dbb1a10e4094e72ac7dc3f11434fa9a8eff3ace1bf7) to its organizer. The balance rose from 9,890.9476184 to 9,893.9467561 test XLM after the 0.0008623 fee. At ledgers 6542822–6542823, the 18 events found in recent history had zero outstanding and the v2 contract held zero native XLM.

A [separate event](https://twoseats-shane2512.vercel.app/events/2e3faf64e6084217fb2caa8c9d7ff3e84f8b8562d4318e4ce69e55906f62c5d9) verified two approved communities and two memberships. It had no funding or voucher. [All nine transaction records](evidence/phase7-members.jsonl) are public.

## Local contract verification on Windows

Install Git, Node 26.12.1 with npm 11.11.0, Rust 1.99.1 with the wasm32v1-none target, and [Stellar CLI 30.1.0](https://github.com/stellar/stellar-cli/releases/tag/v30.1.0). The commands below assume the verified CLI executable is at .tools/stellar.exe. On this workspace the working host toolchain is Windows GNU.

```powershell
$env:RUSTUP_TOOLCHAIN = '1.99.1-x86_64-pc-windows-gnu'
$env:CARGO_HOME = "$PWD\.tools\cargo"
$env:CARGO_TARGET_DIR = "$PWD\.tools\v2-wasm-target"
.\.tools\stellar.exe contract build --manifest-path contract-v2/Cargo.toml --locked
$env:TWOSEATS_V2_WASM = "$env:CARGO_TARGET_DIR\wasm32v1-none\release\twoseats_v2.wasm"
Get-FileHash $env:TWOSEATS_V2_WASM -Algorithm SHA256
$env:CARGO_TARGET_DIR = "$PWD\contract\target"
cargo test --lib --locked --manifest-path contract-v2/Cargo.toml -j 3
$env:TWOSEATS_TEST_COMPILED = '1'
cargo test --lib --locked --manifest-path contract-v2/Cargo.toml -j 3
Remove-Item Env:TWOSEATS_TEST_COMPILED
```

The native Testnet XLM contract is `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`. The local tests use the Soroban host and its built-in native asset contract. See [BUILD_REPORT.md](BUILD_REPORT.md) for current evidence, commit history and release gates.

## Live evidence

Public HTTPS, six signed sessions, the conference settlement and receipt reload were verified. The ledger cannot identify which browser signed each action. An uninterrupted independent-device walkthrough, wallet rejection and phone handoff remain **NOT VERIFIED**. See the [release audit](docs/phase7-audit.md).

The typed client can be checked with `app/node_modules/.bin/tsc.cmd --project app/tsconfig.json`. The source binding comes from the compiled contract interface. Live CLI proof uses disposable Testnet accounts in the operating system credential store. Human wallet signatures use Varial on Testnet.

## Event voucher contract migration

The v2 Testnet contract is `CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV`. The old mentor-clinic contract remains separate. The current v2 implementation and its verification commands are documented in [contract-v2/README.md](contract-v2/README.md).

A local six-account Testnet run created event `c1233470d57177e0aee5c30df41c6c535aa7a25731d21bd3598eb6baaa309a5f` and voucher `0455200a3ad82222686be4d43cc4eb45cf4e8748122441ac073793e241033940`. Its [vendor redemption](https://stellar.expert/explorer/testnet/tx/0a369ca2cbb10917c89ad2d584e6efdbc5c80c4ee0f9cb5c207cda9522a47235) paid 1 test XLM. A separate expired event returned 3 test XLM to the sponsor through its [reclaim transaction](https://stellar.expert/explorer/testnet/tx/7d3bfbd43bd20ab7f6a2d1f4d44d936990024b528b10d834eac81736d73f9a56). The settlement event subsequently returned its remaining 2 test XLM through its [reclaim transaction](https://stellar.expert/explorer/testnet/tx/0f2bcaa9a5c51537e7dc1850ba351f22019a0717d790f1b37177a3b0ba92f448).

An unfunded event was created using a real Varial browser signature in [this confirmed Testnet transaction](https://stellar.expert/explorer/testnet/tx/04cf2696e0dd3ae3456771a675c5437fc91d4736fbbb4ace046930cf897005b5). See [BUILD_REPORT.md](BUILD_REPORT.md) for detailed status and [MIGRATION_REPORT.md](MIGRATION_REPORT.md) for the v1 audit.

Event creation through the local consumer application was also confirmed in [this Testnet transaction](https://stellar.expert/explorer/testnet/tx/c2ea6f7fc2013dc29215d31f35beb2a18e2758c83eac3c397da295996d07ea64); it was created with zero funding.

The local app was subsequently used with six distinct wallets to fund event `67383e8376ebe84cb10ca1af4a59f4436d4bf94a208f72aaa981f18e51bd9924`, approve communities and attendees, consent to voucher `cc4e0238ec2cae975907146688843b9c2fbed79b2b2d12a708bac5186b1904be`, and [redeem 1 test XLM](https://stellar.expert/explorer/testnet/tx/92e6cb000da38cb8a10c55de1a9a1eaba339d6bebaf71cd328a20990c9c60939). The vendor balance change, accounting for the network fee, verified the exact payout. The six wallets ran on one laptop. The public receipt has since been verified on desktop browsers.

## Run the v2 application locally

Use Node 26.12.1 and npm 11.11.0. Install packages with `npm.cmd --prefix app ci`. Copy the root `.env.example` to `app/.env.local` and set the following values for the local Testnet deployment:

```text
NEXT_PUBLIC_TWOSEATS_V2_CONTRACT_ID=CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV
NEXT_PUBLIC_TWOSEATS_V2_WASM_HASH=7056ae08e79c14a62a8baa9fb207d565588faa0fab43f8d3f5139f32b3724640
TWOSEATS_DB_PATH=D:\twoseats\.tools\twoseats-local.db
TWOSEATS_ORIGIN=http://127.0.0.1:3000
```

Use an existing directory for the SQLite path. The database binds itself to the configured origin and contract. Retain it on durable storage for metadata and private profiles. Changing either setting requires a planned data migration. Start the local server with `npm.cmd --prefix app run dev -- --hostname 127.0.0.1`, then open `http://127.0.0.1:3000` in a browser with Varial configured for Testnet.

The configured origin must match the actual browser origin exactly. Set the public origin to HTTPS for deployment and use durable, access-controlled storage. Mobile WalletConnect requires `NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID`, an allowlisted HTTPS origin and a real phone test. The public origin is https://twoseats-shane2512.vercel.app.

Choose **Connect wallet** on any page. Use **Browser wallet** for the Varial desktop extension. On your phone, set Varial to Stellar Testnet, then choose **Mobile wallet → Open Varial** and verify the site and account before approving. Return to the same tab. If the app does not open, use **Copy connection link** and paste it in Varial’s QR scanner. Keep that link private. From a second device, scan the code instead. [Varial connection guide](https://help.varialwallet.com/article/y848tzczm2-how-do-i-connect-to-dapps). If an action opened the chooser, retry that action after connecting. The directory, community lists and receipt links use bounded recent ledger history. A missing listing or link can result from the history window. Keep direct event, invitation and voucher links.

For browser regression tests, start the production build with `npm.cmd --prefix app run start -- --hostname 127.0.0.1 --port 3000`. Run `node app/tests/landing.mjs` and `node app/tests/screens.mjs` from the repository root with Chrome installed. The latter reads public Testnet records from the documented walkthrough and requires those records to remain available. Neither script approves a signature. Use `--capture` to refresh the screenshots.

Checks include `npm.cmd --prefix app run test:unit`, `npm.cmd --prefix app run lint`, `npm.cmd --prefix app run typecheck`, and `npm.cmd --prefix app run build`. The live contract and browser evidence, remaining gates, and transaction links are in [BUILD_REPORT.md](BUILD_REPORT.md).

### Wallet activity

Open the profile icon at the top right on any page. Choose My Events, Incoming invitations, Sent invitations, My Vouchers, My Communities or Joined events. Select the Testnet wallet you used and sign the free sign-in message if prompted. Wallet options opens the existing connection and disconnect controls.

Refresh checks Testnet again. The local database keeps discovered public IDs across visits. History that expired before discovery can be missing, so keep direct links. Run `node app/tests/profile.mjs` with the local site running. After the unit compile, `node --env-file=app/.env.local app/tests/activity.mjs` checks the six public walkthrough wallets against Testnet and the configured metadata database.

### Community onboarding

Select **Create community** on an [active event](https://twoseats-shane2512.vercel.app/events#communities). Use **Copy registration link** to share the page with the admins. Each community needs its own admin wallet, separate from the organizer, vendor and attendees. Enter a public name and review the Testnet fee. The organizer can inspect the registration inside Manage event. Once approved, the community dashboard provides a link and QR for the same URL, `/events/<event-id>/join?community=<community-id>`. A local URL works only on the computer hosting the app.

Each event has independent memberships. Open **My Communities → Past events** for previous groups. A pending request can be rejected by its admin. Approved memberships cannot be removed or switched within the event on this contract. **Networking settings → Save & leave matching** saves your profile with discovery off. Invitations and vouchers retain their original terms. Use a fresh event to start with empty lists.

Open the invitation with the intended wallet. Sign the membership request and leave the page open for approval or return to the same link. The admin can approve selected requests after one review and a separate wallet signature per member. A failed or uncertain decision stops the queue. Refresh to reconcile before retrying. Find a seat keeps networking voluntary.

[Phase 5 report](docs/phase5-onboarding-report.md) includes current verification, the new [payout](https://stellar.expert/explorer/testnet/tx/d6abcabf2719ebc23bb5298c1bf224ab43bbd61fee4470ba199c1e9cd294254d) and [expiry refund](https://stellar.expert/explorer/testnet/tx/233228ee77e5098000a7635f043a11cc1ed93a0b3ba0076bf5d3d040b8f34bfa). Public HTTPS is live. Physical phone verification remains open.
