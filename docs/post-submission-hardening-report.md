# Post-submission hardening

Local branch `post-submission-hardening`. Baseline and judging revision `82d62c9f35adb911a6f5e7540280ee5992675b8c` matched local and GitHub main. Six modified spec files, docs/resume_prompt.md and untracked wallet tests excluded. No writes to the hosted app, submitted evidence or contract code. This is engineering verification, not a formal audit.

## Phase 0

Inspected README, BUILD_REPORT, master prompt, app routes, deployment rewrites, auth/session, matching, storage, activity, tests and contract-v2. Baseline unit and type checks passed. Use a disposable export of 82d62c9, copy app/tests/{baseline,discovery-bench}.cjs from this branch, run `npm --prefix app ci`, `npm --prefix app run test:unit`, then `node --permission --allow-fs-read=* app/tests/baseline.cjs` and the same command for discovery-bench.cjs. Node 26.12.1, npm 11.11.0.

Reproduced five challenges denying the named account and 100 denying all, discarded recovery fields, sender-free proposal key and recipient-only check (source assertions), and a checkpoint moving from 10 to 25 while skipping 11–19. Initial SDK instrumentation patched CommonJS instead of ESM and made an unintended normal read-only activity sync against Testnet. Discarded that result and repeated with ESM and networking disabled. No public load testing.

The controlled benchmark uses SQLite and a 4 ms requested timer for each membership read, synthetic accounts, local event/clock and no network. Counts include the requester, exclude the event and clock, and measure time to first response. Windows timer granularity affects latency.
