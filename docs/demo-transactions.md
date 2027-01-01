# Tech Conference ’27 · 1 January 2027

[Watch the demo](https://youtu.be/reY_Gy3ZXXk) · [Event](https://twoseats-shane2512.vercel.app/events/e6b5ab339e6d95a6a76e2e26884dada8eafbf532d1458d8e9b3d4bf2c7d14c72) · [Receipt without a wallet](https://twoseats-shane2512.vercel.app/events/e6b5ab339e6d95a6a76e2e26884dada8eafbf532d1458d8e9b3d4bf2c7d14c72/receipts/b2011775029894876f05cb356181c99acfebf1b2a405c97406a8ad007113f3de) · [Vendor payment](https://stellar.expert/explorer/testnet/tx/648bd7a709b96ffa175600d88117cc70257978f69a6d7d911cbb4aee8a009a62)

Six distinct Testnet accounts signed 14 successful contract transactions. The organizer deposited **20 test XLM**. Two approved members from different groups consented to the same invitation. The vendor redeemed that voucher for **20 test XLM**. The event now has zero available, zero reserved and zero refunded. This supersedes the earlier funded snapshot at ledger 6552250. No real currency was transferred.

## What the ledger shows

Both attendees proposed a meeting, five seconds apart. The second proposal became the voucher. Its proposer signed at ledger 6553488, the other attendee accepted at 6553549 and the vendor redeemed at 6553606. The reverse proposal read Pending and unredeemed at audit time. Both memberships are marked used. A pending invitation does not lock a second voucher. Neither invitations nor payment establish that the two people met.

The edited video shows the request queue and an accepted state. The second community registration, the member’s original request gesture and the recipient’s signing gesture happened offscreen. The signed calls below independently establish the on-chain actions. Signatures identify accounts, not devices or people.

| UTC | Ledger | Signed operation | Source role | Fee in stroops | Explorer |
|---|---:|---|---|---:|---|
| 06:17:08 | 6552113 | `create_event` | organizer | 3663623 | [56d0ce5f84dd…](https://stellar.expert/explorer/testnet/tx/56d0ce5f84dda7c36741602d7342f01ac22b828ab538b6723b2e7f0ce7ce71b0) |
| 06:18:28 | 6552129 | `fund_event` | organizer | 8943 | [eb2072c42b08…](https://stellar.expert/explorer/testnet/tx/eb2072c42b081baea3461bd17403a240ee523d28d67e9852d8e8f37d313a9009) |
| 07:12:18 | 6552775 | `register_community` | adminA | 3148558 | [8259c9826e47…](https://stellar.expert/explorer/testnet/tx/8259c9826e470a18a61f0b0211b5b52d256d36130b739df58ce1f97f5944e594) |
| 07:13:58 | 6552795 | `approve_community` | organizer | 4572 | [1f39f172e9fc…](https://stellar.expert/explorer/testnet/tx/1f39f172e9fcea559d1a235e938f2e8ba8a04ab054582e7a7b1f55d03800bade) |
| 07:34:18 | 6553039 | `request_join` | attendeeA | 1696621 | [c5a167afe54a…](https://stellar.expert/explorer/testnet/tx/c5a167afe54a79963556efd3afe0cf38e72ce056e0d284ce972037d99cd68157) |
| 07:35:43 | 6553056 | `approve_member` | adminA | 5230 | [fe4141df1aa4…](https://stellar.expert/explorer/testnet/tx/fe4141df1aa4c0a28e724108a7b09f9ab4a803a80f1ad9ca472353861ae287cf) |
| 07:37:08 | 6553073 | `register_community` | adminB | 3151198 | [f0f2d89e2abe…](https://stellar.expert/explorer/testnet/tx/f0f2d89e2abe4ce1c74bb89f94d95484e8ebbfee5e417bd2f2e67005be440276) |
| 07:39:28 | 6553101 | `approve_community` | organizer | 4572 | [62e9742fc073…](https://stellar.expert/explorer/testnet/tx/62e9742fc073a2c93a4655086b61324c94ed4883c19e18d39eb59b73a0b4ee2b) |
| 07:41:53 | 6553130 | `request_join` | attendeeB | 1696621 | [46853244b989…](https://stellar.expert/explorer/testnet/tx/46853244b98996cedfa193b5f906371d09458bbd9d70a4c11b180d85a591dbb6) |
| 07:42:23 | 6553136 | `approve_member` | adminB | 5230 | [fa999512de1e…](https://stellar.expert/explorer/testnet/tx/fa999512de1eff31994860649a95cc1e5059db5befc6e3d4138c687cb38f9078) |
| 08:11:38 | 6553487 | `propose_pair` | attendeeB | 4754415 | [62d592f619ae…](https://stellar.expert/explorer/testnet/tx/62d592f619ae726c7495e614e9e80142083a6ff7c10974037d65ae666ec2d1ab) |
| 08:11:43 | 6553488 | `propose_pair` | attendeeA | 4754415 | [5d446f9b967a…](https://stellar.expert/explorer/testnet/tx/5d446f9b967a4343819ab0b53a2eb8b234f344646dcab7bb5c1ead46fc3a1b0b) |
| 08:16:48 | 6553549 | `accept_pair` | attendeeB | 9686 | [b9d229d8ed6e…](https://stellar.expert/explorer/testnet/tx/b9d229d8ed6ecb1fe8f2a454a85ceeb2cd84aac8d4d07a6a8ca7a4d3f317f95f) |
| 08:21:33 | 6553606 | `redeem` | vendor | 10775 | [648bd7a709b9…](https://stellar.expert/explorer/testnet/tx/648bd7a709b96ffa175600d88117cc70257978f69a6d7d911cbb4aee8a009a62) |

## Balance reconciliation

Values are integer stroops. Ten million stroops equal one test XLM. RPC operation metadata records the account balance after the transaction fee has already been charged.

| Source | Before operation | After operation | Operation change | Separate fee | Net change including fee |
|---|---:|---:|---:|---:|---:|
| Organizer at funding | 100,006,311,740 | 99,806,311,740 | −200,000,000 | 8,943 | −200,008,943 |
| Vendor at redemption | 99,981,303,793 | 100,181,303,793 | +200,000,000 | 10,775 | +199,989,225 |

All 14 transaction fees total 22,914,459 stroops. Event arithmetic in test XLM is `funded 20 = available 0 + reserved 0 + paid 20 + refunded 0`. At ledgers 6555973–6555975 the separate escrow check discovered 19 events and measured zero outstanding and zero held. Discovery is bounded by RPC retention. This event has no reclaimable remainder. The [separate refund](https://stellar.expert/explorer/testnet/tx/08559dd6427b1ecca7a21dbb1a10e4094e72ac7dc3f11434fa9a8eff3ace1bf7) concerns a different event.

## Reproduce without signing

From the repository root with the [app prerequisites](../README.md), run the following commands. The verifier reads the [public account and transaction manifest](../evidence/tech-conference-27.json). It checks the Testnet passphrase, executable, six source signatures across all calls, hashes, fees, event and returned IDs, both memberships, voucher state and operation balances. It submits nothing.

```powershell
npm.cmd --prefix app ci
npm.cmd --prefix app run test:unit
node app/tests/verify-demo.mjs
```

[Verifier source](../app/tests/verify-demo.mjs). Missing historical RPC entries or a Testnet reset can prevent a later replay. A missing record is not a successful check. No private inputs or wallet connections are needed.

| Identifier | Value |
|---|---|
| Soroban contract | `CBO2WKYFGIEU63PTBNQY3D7MX3WUASHMFCN4OLPAEJMWCRKWYBVWOUPV` |
| Event | `e6b5ab339e6d95a6a76e2e26884dada8eafbf532d1458d8e9b3d4bf2c7d14c72` |
| Group A | `74cf9dfc4336f8c1a67b5b24dd9b722a6393cbb5dd52c981b729b31f0d4447d7` |
| Group B | `f997c1f6f3651c81fdc0ecd400ae33ca00c6b2048834102a0e6d8b49f382a9a7` |
| Accepted pair and voucher | `b2011775029894876f05cb356181c99acfebf1b2a405c97406a8ad007113f3de` |
| Reverse proposal | `7210ca0b31f507ecf2d33d4d4c75319ed25e2d20e76161a1768653b2bda8363b` |
