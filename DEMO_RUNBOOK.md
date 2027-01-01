# TwoSeats demo runbook

## Review the result in under a minute

1. Open the [Tech Conference ’27 receipt](https://twoseats-shane2512.vercel.app/events/e6b5ab339e6d95a6a76e2e26884dada8eafbf532d1458d8e9b3d4bf2c7d14c72/receipts/b2011775029894876f05cb356181c99acfebf1b2a405c97406a8ad007113f3de) in a fresh tab. No wallet is required. Look for **Redeemed**, **Vendor paid** and **20.0000000 test XLM**. Refresh and check the same result.
2. Compare [acceptance](https://stellar.expert/explorer/testnet/tx/b9d229d8ed6ecb1fe8f2a454a85ceeb2cd84aac8d4d07a6a8ca7a4d3f317f95f) with [vendor redemption](https://stellar.expert/explorer/testnet/tx/648bd7a709b96ffa175600d88117cc70257978f69a6d7d911cbb4aee8a009a62). They reference the same voucher. The organizer deposited 20 test XLM. The vendor received exactly 20 before its separate network fee. The [transaction report](docs/demo-transactions.md) gives all 14 signed calls, roles and operation balances.
3. To see the steps, play the [three-minute pitch](https://youtu.be/reY_Gy3ZXXk). The product demo starts at [00:46](https://youtu.be/reY_Gy3ZXXk?t=46), matching at [01:47](https://youtu.be/reY_Gy3ZXXk?t=107), redemption at [02:23](https://youtu.be/reY_Gy3ZXXk?t=143) and the receipt at [02:33](https://youtu.be/reY_Gy3ZXXk?t=153). The membership request and recipient signature were offscreen. The recorded results and signed transaction evidence cover those steps.

The public event is a spent example. Never fund it for a replay. If a hosting cold start delays the page, retry after the API wakes. If Testnet history expires, identify the recording and saved records as historical evidence.

## Demonstrate a unilateral attempt safely

One proposal leaves the voucher locked. In the recording, pause at [02:11](https://youtu.be/reY_Gy3ZXXk?t=131) before the reply. The [reverse proposal](https://stellar.expert/explorer/testnet/tx/62d592f619ae726c7495e614e9e80142083a6ff7c10974037d65ae666ec2d1ab) is a second example that never settled. A pending screen alone cannot prove contract enforcement.

For a reproducible rejection, follow the [compiled contract setup](contract-v2/README.md) using the repository root. After setting the Wasm and target paths, run the isolated case below.

```powershell
$env:TWOSEATS_TEST_COMPILED='1'
cargo test --lib --locked --manifest-path contract-v2/Cargo.toml acceptance_reserves_and_vendor_redeems_exactly_once
Remove-Item Env:TWOSEATS_TEST_COMPILED
```

At Testnet ledger 6556072, two unsigned vendor redemption simulations returned contract error 10 (`State`). One referenced the pending reverse invitation. The other referenced the spent voucher. Neither had a transaction hash or cost a fee. After the event cutoff the contract checks expiry first. The compiled case above tests the same two denials with a controlled clock.

## Optional new event with independent wallets

Use only the [public Testnet application](https://twoseats-shane2512.vercel.app) and six separately controlled funded Testnet wallets. Each signer must review the account, origin, role, network, fee, amount and recipient. Never share keys, private pairing codes or wallet session data. Stop on any mismatch. No step below runs automatically.

1. **Organizer** creates a new event with the vendor’s public address, an open time window and a voucher price of 1 test XLM. Save the event link. Fund the event separately with 1 test XLM. Confirm the funded balance on reload.
2. **Two admins** each select Create community and register a different group. The organizer approves both. Each admin shares their own approved invitation link.
3. **Two attendees** join different groups, each using their own invitation. Each admin approves their member. Both attendees independently opt in to discovery and choose a shared interest.
4. **First attendee** sends one invitation. Keep the other attendee idle. Verify Pending, no redeemable voucher and no reserved funds. The proposal already records the sender’s consent. Do not send a second invitation.
5. **Second attendee** reviews and accepts that invitation. Confirm one voucher ID and the move from available to reserved. Both attendees must see the same voucher.
6. **Vendor** opens the voucher QR or link, verifies the amount and signs once. Refresh the public receipt. Compare the payment transaction to the vendor balance change plus its fee. Verify the spent control stays disabled. Never sign again to resolve an uncertain response. Check the original hash first.
7. **Optional expiry check** uses a separate event with unused funds. Only the original organizer can reclaim after the cutoff. The [previous 3 test XLM refund](https://stellar.expert/explorer/testnet/tx/08559dd6427b1ecca7a21dbb1a10e4094e72ac7dc3f11434fa9a8eff3ace1bf7) is independent of the conference. The live conference cannot demonstrate a refund on its paid voucher.

Test XLM has no cash value. The contract establishes account consent and payment. It cannot establish physical attendance, delivery of coffee or the quality of the conversation.
