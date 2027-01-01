# TwoSeats demo guide

[Open the app](https://twoseats-shane2512.vercel.app) · [Watch the submitted pitch](https://youtu.be/reY_Gy3ZXXk) · [Check the receipt](https://twoseats-shane2512.vercel.app/events/e6b5ab339e6d95a6a76e2e26884dada8eafbf532d1458d8e9b3d4bf2c7d14c72/receipts/b2011775029894876f05cb356181c99acfebf1b2a405c97406a8ad007113f3de) · [All transaction records](docs/demo-transactions.md) · [Terminal guide](README.md#verify-from-a-terminal)

Use this as a checklist during a walkthrough. **Stellar Testnet only.** Browsing and verification need zero wallets. A new payout needs six different funded Testnet accounts. You can use one laptop for the six roles. That does not verify cross-device signing.

## Path A · Inspect a completed event

1. Open the [Tech Conference ’27 receipt](https://twoseats-shane2512.vercel.app/events/e6b5ab339e6d95a6a76e2e26884dada8eafbf532d1458d8e9b3d4bf2c7d14c72/receipts/b2011775029894876f05cb356181c99acfebf1b2a405c97406a8ad007113f3de) in a fresh tab. Leave the wallet disconnected. Check **Redeemed**, **Vendor paid**, **20.0000000 test XLM** and the vendor ending in `6QNXJR`. Refresh and compare the voucher ID.
2. In the [funding transaction](https://stellar.expert/explorer/testnet/tx/eb2072c42b081baea3461bd17403a240ee523d28d67e9852d8e8f37d313a9009), check the organizer’s 20 test XLM deposit. Compare the [proposal](https://stellar.expert/explorer/testnet/tx/5d446f9b967a4343819ab0b53a2eb8b234f344646dcab7bb5c1ead46fc3a1b0b), [acceptance](https://stellar.expert/explorer/testnet/tx/b9d229d8ed6ecb1fe8f2a454a85ceeb2cd84aac8d4d07a6a8ca7a4d3f317f95f) and [redemption](https://stellar.expert/explorer/testnet/tx/648bd7a709b96ffa175600d88117cc70257978f69a6d7d911cbb4aee8a009a62). The invitation accepted by B is the same ID the vendor redeemed. The [opposite invitation](https://stellar.expert/explorer/testnet/tx/62d592f619ae726c7495e614e9e80142083a6ff7c10974037d65ae666ec2d1ab) never paid out.
3. Check [all 14 signatures and balance changes](docs/demo-transactions.md). The vendor received 200,000,000 stroops gross and paid a separate 10,775-stroop fee. A [3 test XLM refund](https://stellar.expert/explorer/testnet/tx/08559dd6427b1ecca7a21dbb1a10e4094e72ac7dc3f11434fa9a8eff3ace1bf7) belongs to a different event.
4. Watch [event setup](https://youtu.be/reY_Gy3ZXXk?t=46), [community approval](https://youtu.be/reY_Gy3ZXXk?t=74), [mobile matching](https://youtu.be/reY_Gy3ZXXk?t=107), [pending consent](https://youtu.be/reY_Gy3ZXXk?t=131), [voucher](https://youtu.be/reY_Gy3ZXXk?t=137), [redemption](https://youtu.be/reY_Gy3ZXXk?t=143) and [receipt](https://youtu.be/reY_Gy3ZXXk?t=153). The second registration, membership request gesture and recipient signature happen offscreen. Their signed calls are in the ledger record.

The recorded event is spent. Keep its IDs for comparison only. Recent-history links may disappear before contract state does. If the hosted API is waking up, check [health](https://twoseats-shane2512.vercel.app/api/health) and retry. If a record has expired or Testnet has reset, distinguish the saved evidence from a current verification.

## Path B · Run a new event on the website

### 1. Prepare the signers

Create disposable Testnet accounts in Varial and fund each public `G…` address via [Stellar Lab / Friendbot](https://lab.stellar.org/account/fund) with **Testnet** selected. Use a separate browser profile per role or disconnect, switch accounts in Varial, reconnect and verify the address every time. Keep a local note of the six public addresses. Never enter a recovery phrase, secret key or WalletConnect pairing link into a shared note.

| Role | Example | Keep handy | Contract calls on the direct path |
| --- | --- | --- | ---: |
| Organizer | Event host | Vendor address and event link | 4 |
| Community admin A | Alpha | Alpha dashboard and invite | 2 |
| Community admin B | Beta | Beta dashboard and invite | 2 |
| Attendee A | Maya | Alpha invite and outgoing pair link | 2 |
| Attendee B | Arjun | Beta invite and incoming pair link | 2 |
| Vendor | Coffee counter | Vendor redemption link | 1 |

That is **13 signed transactions** if you send just one invitation. The recording has 14 because both attendees proposed. Wallet access and free login messages are additional prompts. A free sign-in message names the site, account, Testnet, nonce and expiry. A contract transaction can charge a network fee. Review the action, addresses, amount, network and maximum fee before signing. Stop on mismatches or warnings.

- **Desktop** — [Open TwoSeats](https://twoseats-shane2512.vercel.app) → **Connect wallet → Browser wallet** with the Varial extension enabled.
- **Phone** — Open the same HTTPS site in Chrome → **Connect wallet → Mobile wallet → Open Varial**. Approve one Testnet account and return to the same tab. For a second device scan the connection QR. If necessary paste **Copy connection link** into Varial’s scanner privately. [Varial help](https://help.varialwallet.com/article/y848tzczm2-how-do-i-connect-to-dapps)
- **After connecting** — Retry the original action if it only opened the chooser. After submitting, wait for ledger confirmation. If the result is uncertain, save the hash and recheck it before doing anything else.

### 2. Organizer creates and funds

- [ ] Open [Create event](https://twoseats-shane2512.vercel.app/events/new). Enter `Coffee at the workshop` and `One coffee each for two attendees.` Set the start a few minutes ago and the end about two hours ahead in local time. Enter the **vendor’s** public address. Set **Price per voucher in test XLM** to `1` for the pair.
- [ ] **Review event** → sign the login message if prompted → check the terms → **Sign and create event**. Save the event ID, event URL and transaction hash. The event starts unfunded.
- [ ] **Fund your event** → enter `1` → **Review deposit → Sign and submit**. Check the contract and event ID. Reload **Manage event**. Expect 1 available, 0 reserved and 0 paid. Share the event link with both admins.

### 3. Two admins register and the organizer approves

- [ ] Admin A opens the event → **Create community** → enters `Alpha` → reviews the fee → **Register community**. Approve the free message and registration transaction when prompted. Save the dashboard URL. Use **Copy review link** for the organizer.
- [ ] Admin B repeats with `Beta` and a different wallet. Each admin runs only one community here.
- [ ] Organizer opens each review link or **Manage event → Review communities → Inspect registration**. Verify the event, admin address and community ID. **Approve community** twice, once for each registration.
- [ ] Admins refresh their own dashboards. **Copy invite link** or show the membership QR only after approval. Send Alpha’s to A and Beta’s to B. A registration link creates a group. A membership invite joins one.

### 4. Attendees join and admins verify

- [ ] A and B open their own membership links. Check the group, event and account. Choose **Request to join**, sign and wait for **Waiting for community approval**. Keep the tab or bookmark the link. Membership alone leaves discovery off.
- [ ] Each corresponding admin opens **Member requests → Sign in to load requests**. Verify the public address against the intended member → **Approve → Confirm & open wallet**. Sign and check **Approved members**. If a request is missing, use **Look up wallet on Testnet**.
- [ ] The join screen checks about every 15 seconds. **Refresh status** or reopen the link. Approved attendees proceed to **Find a seat**. A rejected pending request can be sent again. Approved membership cannot be switched or deleted for this event.

### 5. Both opt in, then one invites

- [ ] Both choose **Sign in to find people**. Use different display names, enter `coffee, design`, tick **I want to see suggestions and be discoverable** and select **Save & find people**. Refresh suggestions after both have saved.
- [ ] Only A selects B → **Review invitation → Sign and submit**. Use **Copy invitation link** and share it privately with B. A’s proposal is A’s consent. Pause before B replies. The pair should be pending and the organizer should still see **1 available, 0 reserved**.
- [ ] B opens the link or **Profile → Incoming invitations**, checks A and the cutoff, then chooses **Review acceptance → Sign and submit**. Check **Accepted → Open shared voucher** from both accounts. Compare IDs. Now **0 available, 1 reserved, 0 paid**.
- [ ] To test refusal separately, use **Review decline** as B or **Review cancellation** as A while still pending. No funds are reserved. Create a new proposal if both still wish to proceed.

### 6. Vendor redeems exactly once

- [ ] A or B selects **Copy vendor link** or presents the voucher QR. The vendor can also open the event and enter the voucher ID under **Check voucher**. Use **Open vendor redemption** if on the attendee page.
- [ ] The designated vendor records the starting balance, checks the recipient, expiry and 1 test XLM price, then chooses **Review redemption → Sign and submit**. Wait for confirmation. Save the hash and fee.
- [ ] Open **View receipt** → **Copy receipt link**. Open in a fresh tab without a wallet. Refresh. Confirm **Redeemed**, **Vendor paid**, **1.0000000 test XLM** and the same vendor and voucher ID. Reopen redemption and verify there is no second redemption action. The event should show **0 available, 0 reserved, 1 paid**.
- [ ] With no other vendor activity, the balance increase plus the charged fee must equal 10,000,000 stroops. A signed prompt or a QR code alone proves no payment.

### 7. Optional separate expiry check

Create a **different** event for the same organizer and vendor, with an end time that allows creation and funding to confirm. Deposit 1 test XLM and leave it unused. Keep the event link. Once the ledger reaches the end time, the organizer opens **Manage event → Check refund → Review refund → Sign and submit**. Verify 1 refunded, 0 available, 0 reserved and the organizer balance increase plus fee. A spent voucher cannot be refunded. An accepted but unredeemed reservation also returns to the organizer on reclaim.

## If a step fails

| Symptom | Next check |
| --- | --- |
| Wrong wallet or unexpected fee | Decline. Check the account and network, disconnect and reconnect. If you already submitted, check the hash first. |
| No join or matching option | Check the event window, approved group, correct attendee account and both opt-ins. Use **Refresh suggestions**. A used membership cannot earn another voucher at this event. |
| Missing invitation | Open the original pair link with B. Use **Sent invitations** on A to recover it. Never send an opposite invitation as a reply. |
| Interrupted batch | Refresh the dashboard and check each address. Each approval needs a separate signature. Retry only confirmed pending rows. |
| Empty history after reload | Look up the 64-character event ID at [Events](https://twoseats-shane2512.vercel.app/events#event-id). Use saved deep links. Recent activity is bounded. |

## Verification from a clone

From the repository root with Node 26.12.1 and npm 11.11.0, run each step only if the previous one succeeds. On Windows use `npm.cmd` if PowerShell blocks `npm`.

```sh
npm --prefix app ci
npm --prefix app run test:unit
node app/tests/deployment-live.cjs
node app/tests/verify-demo.mjs
```

The last line of a successful replay identifies ledger `6553606` and `redeem vendor`. Check exit code zero. This uses public RPC reads and generates no transactions. See the [README](README.md#verify-from-a-terminal) for expected balances, the refund check, local setup, compiled rejection tests and an optional fresh six-account CLI run.

At ledger 6556072, unsigned simulations of redemption against the pending reverse proposal and against the spent voucher both returned contract error 10 (`State`). Neither produced a transaction hash. After expiry the contract can reject on the time check first. For a controlled clock, run `acceptance_reserves_and_vendor_redeems_exactly_once` using the [compiled test setup](README.md#build-and-test-the-contract).

Record only public evidence for a new run. Keep the event and community IDs, pair ID, accepted voucher ID, receipt URL, transaction hashes, fees and before/after balances together. Record any device and wallet observations separately. The ledger establishes account authorization and settlement. It cannot prove identity, attendance, coffee delivery or whether anyone made a friend.
