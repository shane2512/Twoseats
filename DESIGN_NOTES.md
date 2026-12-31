# TwoSeats landing page

Shane supplied `full (1).mp4`, 1280 × 800 at 30 fps, 15.33 seconds, no audio. Watch indexed the local recording as `f0b3d01bf8365895`. Checked its six selected frames, a half-second contact sheet and full-resolution frames including the first and last. The recording has a desktop pointer and gives no phone or opened-menu examples. Scroll distance, easing and these interactions are inferred.

| Time | Observations and mapping to the landing route |
| --- | --- |
| 00:00–01.35 | A gray field with a fine dot screen. A moving white reflection curves from upper left to lower right. Fixed white mark, four circular controls, one red. Right-aligned column of tight, left-set type. Replace the price with the two-person voucher and link to event discovery and creation. Use the side tab for Testnet, with no implied award. |
| 01.35–02.45 | The thin full-width wordmark rolls up through a fixed mask, leftmost glyph first. Draw TWOSEATS as individual outlines. Two copies of each glyph exchange places as the viewport moves. |
| 02.10–03.55 | One wide text panel beside four dark rounded tiles with animated pixel diagrams. Explain who participates and how to join. Gray recedes to charcoal. |
| 03.55–05.10 | A dotted vertical ruler crosses from center toward 30% width and the process heading rises through a mask. |
| 05.10–07.50 | Three fixed-position steps change as the highlighted band moves. Explain membership, mutual opt-in and one shared voucher. |
| 07.50–10.30 | Successive words brighten, ending with a red accent. The ruler tips into depth, becoming a striped path. |
| 10.30–11.95 | Text dims, the path centers and the camera advances until one dotted slab fills the screen. Transition through that slab into the light scene. |
| 11.95–13.00 | A soft white field and a two-line black heading with a red final word. |
| 13.00–15.33 | Tilted panels sweep left to right in perspective over the heading. Use original conversation prompts and a final event action in place of the agency portfolio. The clip ends mid-gallery. |

Use local DM Sans and original artwork. No reference pixels, logos, testimonials or example listings are shipped. Timing refers to checkpoints in a user-controlled scroll, with a static reading order for reduced motion and no script. The laptop-only walkthrough remains separate from phone verification.

## Landing review

At 1280 × 800 the side margins are 34 px, the control circles are 42 px, the opening heading starts at 30% height and the wordmark occupies the lowest 276 px. The main colors are graphite `#525252`, near-black `#111111`, white and red-orange `#ed3006`. A canvas samples a moving reflection as white dots. GSAP rolls a second copy of each letter into the SVG mask. Lenis smooths wheel input and leaves touch scrolling native. ScrollTrigger drives the path, text and cards in both directions. The pause control releases the sticky section and stacks its contents. The final card extends the unfinished clip to give visitors a way into the app.

On portrait screens the reflection sits above the headline. The ruler fades behind the lower text and each poster travels according to its width. The four controls open Help, toggle motion, open the existing wallet controls and show navigation. Escape closes the dialogs. The Testnet tab links to Help.

| View | Desktop | Narrow browser |
| --- | --- | --- |
| Before | [1280 × 800](evidence/landing/before-1280.png) | [360 × 800](evidence/landing/before-360.png) |
| Opening | [Desktop](evidence/landing/after-1280.png) | [Narrow](evidence/landing/after-360.png) |
| Roles | [Desktop](evidence/landing/roles-1280.png) | |
| Steps | [Desktop](evidence/landing/step-1280.png) | [Narrow](evidence/landing/step-360.png) |
| Transition | [Desktop](evidence/landing/transition-1280.png) | [Narrow](evidence/landing/transition-360.png) |
| Conversation prompts | [Desktop](evidence/landing/gallery-1280.png) | [Narrow](evidence/landing/gallery-360.png) |
| Event links | [Desktop](evidence/landing/end-1280.png) | [Narrow](evidence/landing/end-360.png) |

## December 31 · All routes

Shane approved the remaining screens. The opening’s dot field, white outlined mark, tightly spaced DM Sans, graphite tones and arrow pills continue through navigation, role screens and Help. The flowing line illustrations use a series of ellipses sampled through a halftone mask. They settle after a single motion. The role panels echo the rounded tiles at 02.10. The three steps from 05.10–07.50 inform the attendee journey from joining to invitation. The bright scene at 11.95 informs the voucher and receipt. Transaction details stay still during review. Reduced motion removes the entrance effects.

Connect wallet now opens the [same wallet chooser](evidence/screens/after-wallet-320.png) everywhere. On narrow screens the ID form precedes discovery results and event actions precede the ledger details.

| Screen | 1280 px | 360 px |
| --- | --- | --- |
| Events | [Desktop](evidence/screens/after-events-1280.png) | [Narrow](evidence/screens/after-events-360.png) |
| Create | [Desktop](evidence/screens/after-create-1280.png) | [Narrow](evidence/screens/after-create-360.png) |
| Overview | [Desktop](evidence/screens/after-overview-1280.png) | [Narrow](evidence/screens/after-overview-360.png) |
| Manage | [Desktop](evidence/screens/after-manage-1280.png) | [Narrow](evidence/screens/after-manage-360.png) |
| Fund | [Desktop](evidence/screens/after-fund-1280.png) | [Narrow](evidence/screens/after-fund-360.png) |
| Registration | [Desktop](evidence/screens/after-registration-1280.png) | [Narrow](evidence/screens/after-registration-360.png) |
| Review | [Desktop](evidence/screens/after-review-1280.png) | [Narrow](evidence/screens/after-review-360.png) |
| Members | [Desktop](evidence/screens/after-members-1280.png) | [Narrow](evidence/screens/after-members-360.png) |
| Join | [Desktop](evidence/screens/after-join-1280.png) | [Narrow](evidence/screens/after-join-360.png) |
| Matches | [Desktop](evidence/screens/after-matches-1280.png) | [Narrow](evidence/screens/after-matches-360.png) |
| Pair | [Desktop](evidence/screens/after-pair-1280.png) | [Narrow](evidence/screens/after-pair-360.png) |
| Voucher | [Desktop](evidence/screens/after-voucher-1280.png) | [Narrow](evidence/screens/after-voucher-360.png) |
| Redeem | [Desktop](evidence/screens/after-redeem-1280.png) | [Narrow](evidence/screens/after-redeem-360.png) |
| Reclaim | [Desktop](evidence/screens/after-reclaim-1280.png) | [Narrow](evidence/screens/after-reclaim-360.png) |
| Receipt | [Desktop](evidence/screens/after-receipt-1280.png) | [Narrow](evidence/screens/after-receipt-360.png) |
| Help | [Desktop](evidence/screens/after-help-1280.png) | [Narrow](evidence/screens/after-help-360.png) |

The [screens folder](evidence/screens/) also includes the original directory, creation, overview, join, matches, voucher and Help views at both widths. The captures use the local production build and a clean Chrome profile. The unlocked QR and signing states require an eligible live voucher and participating wallets.

### Profile navigation

The round profile control follows the landing controls and opens a native popover. On small screens the Help link stays inside the menu to leave space for the profile and wallet controls. A selected section has a white pill and its own URL. Narrow layouts use two columns of links.

| View | Desktop | Narrow |
| --- | --- | --- |
| Profile dropdown | [1280](evidence/screens/profile-menu-1280.png) | [360](evidence/screens/profile-menu-360.png) |
| Disconnected profile | [1280](evidence/screens/profile-tabs-1280.png) | [360](evidence/screens/profile-tabs-360.png) |

### Phase 5 UX refinement

The same December reference applies. The 02.10–03.55 panels separate invitation sharing from approvals. The 05.10–07.50 sequence now moves from a confirmed membership to optional matching without an intermediate button. Registration uses one name field. On the narrow invitation the CTA fits the first screen. Public names come from verified metadata. The account, event and group remain visible during signing review. The group QR uses integer module sizing and a four-module quiet zone.

| Screen | Before | After |
| --- | --- | --- |
| Registration | [Desktop](evidence/onboarding/before-registration-1280.png) | [Desktop](evidence/onboarding/after-registration-1280.png) · [Narrow](evidence/onboarding/after-registration-360.png) |
| Attendee | [Narrow](evidence/onboarding/before-join-360.png) | [Direct invite](evidence/onboarding/after-direct-360.png) · [Desktop](evidence/onboarding/after-direct-1280.png) |
| Organizer | [Separate review](evidence/onboarding/before-organizer-1280.png) | [Dashboard](evidence/onboarding/after-organizer-1280.png) |
| Community admin | [Narrow](evidence/onboarding/before-members-360.png) | [Narrow](evidence/onboarding/after-members-360.png) · [Desktop](evidence/onboarding/after-members-1280.png) |
| Matching | [Membership screen](evidence/onboarding/before-matching-360.png) | [Private sign-in](evidence/onboarding/after-matching-360.png) |

See the [onboarding report](docs/phase5-onboarding-report.md) for the boundaries of the evidence. The capture of a pending registration predates the smaller fallback labels for records without display metadata.
