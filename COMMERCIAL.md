# Telegraph Listing Desk — Commercial Summary

## 1. Who is the buyer?
A crypto exchange's **listings desk** (and, secondarily, token-launch platforms, DAO treasuries and OTC desks that screen tokens before touching them). The buyer is the person who today waits days for a manual listing review and signs off on listing risk.

## 2. How often does the buyer need it?
**Every listing decision** — an active exchange reviews several candidate tokens per week; a launchpad screens every applicant. Each review is one memo: 6 paid Telegraph calls, $0.06, under a minute. The desk is built to run unattended on every candidate that arrives.

## 3. What problem does it solve?
Manual listing review is slow, opaque and inconsistent: an analyst reads a contract, checks sanctions lists, eyeballs a contributor's socials, and writes a memo from memory. Nobody can reproduce the decision, nobody can prove what evidence it rested on, and a typo'd address can silently waste the whole review. The Listing Desk makes the review **machine-bought, machine-scored and machine-evidenced**: every finding cites a named miner, a receipt and a verifiable signal hash, and the scoring rules are written down in code, not in someone's head.

## 4. What does it cost?
**$0.06 per memo** in live mode (6 Telegraph intents × $0.01, Sepolia test USDC today; the same x402 pricing on the live network when the node ships there). The app itself is MIT-licensed and free; the only marginal cost is the per-decision intelligence. A manual review costs hours of analyst time; this costs six cents and a minute.

## 5. What is the adoption path?
1. **Reproduce it (today):** clone the repo, `npm install`, run both fixtures in mock mode ($0) — a LIST memo and a REJECT memo in under a minute.
2. **Run it live:** fund the throwaway Sepolia wallet (PoW faucet → mint test USDC → deposit into Telegraph escrow; helpers `mint-usdc.mjs` + `deposit-escrow.mjs` in the repo), drop `--mock`, and the same memos come back from live miners with real receipts and signal hashes. Done and evidenced 2026-12-01: 3 fixtures × 5 paid intents on the escrow rail, signal hashes re-verified with `desk verify`.
3. **Point it at a real queue:** feed the desk real candidate contracts; every memo lands in `evidence/` with a full audit trail a compliance reviewer can re-verify with `node bin/desk.js verify <signal-hash>`.
4. **Adopt the verdicts:** LIST goes to the fast track, REVIEW goes to a human with the findings table attached, REJECT is blocked with the cited evidence. The desk never auto-lists on uncertain evidence.
