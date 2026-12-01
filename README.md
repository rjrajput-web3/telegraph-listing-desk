# Telegraph Listing Desk

An autonomous token-listing risk desk for **Telegraph Hackathon Season II — Apps & Agents track, Mission 01 Exchange (Route 1: Autonomous listing review)**.

Give it a candidate token contract, a block, the token name, a contributor handle and a code excerpt. It buys six answers from Telegraph miners over x402 (Sepolia test USDC, $0.01 each), scores them with documented rules, and emits a **signed listing risk memo — LIST / REVIEW / REJECT** — with a findings table, per-intent miner/receipt/cost, and a full evidence ledger (requests, responses, receipts, signal hashes).

**Starred the bounties repo as `rjrajput-web3`** (required by the submission checklist): `gh api -X PUT user/starred/telegraphprotocol/bounties`.

## How it works

```
contract + block + name + account + code
        │  client-side validation BEFORE any payment
        ▼
  6 parallel Telegraph intents ($0.06 per memo)
    1. SECURITY_REVIEW_GENERAL          typed audit signal (32 miners)
    2. SMART_CONTRACT_AUDIT_GENERAL     query-only 2nd opinion — QUOTED, never parsed (no schema)
    3. ONCHAIN_METRIC_VERIFY_GENERAL    balance at block (44 miners)
    4. SANCTIONS_SCREENING_MATCH_GENERAL name screening (28 miners)
    5. SOCIAL_BOT_DETECTION_GENERAL     contributor handle (16 miners)
    6. CODE_REVIEW_GENERAL              code excerpt (18 miners)
        │  rule-based scoring (see below)
        ▼
  memo.md + memo.html + evidence/<run-id>/ + evidence/runs.jsonl
```

### Scoring rules (also documented in `src/scoring.js`)

| Rule | Trigger | Outcome |
|------|---------|---------|
| R1 | Security review verdict `Insecure` | **REJECT** |
| R2 | Sanctions `matched = true` | **REJECT** |
| V1 | `vulnerability_count > 0` or verdict `Needs changes` | REVIEW |
| V2 | Social verdict `bot` / `likely_bot` | REVIEW |
| V3 | Social verdict `inconclusive` | REVIEW |
| V4 | Code review `Request changes` / `Comment` | REVIEW |
| V5 | Any intent errored / timed out / missing scored field | REVIEW |
| V6 | Any other conflicting or uncertain evidence | REVIEW |

**LIST** only when all of these hold: security `Secure` + 0 vulnerabilities, sanctions clear, social `human`/`likely_human`, code `Approve`, on-chain scored balance present, no errors. Conflicting or uncertain evidence resolves to **REVIEW, never auto-LIST**. The audit second opinion is quoted, never scored.

Only one field per intent is `scored` (on-chain verifiable: `vulnerability_count`, `matched`, `balance_gwei`). Everything else is miner prose — the memo cites it as a **claim, not a verified fact**.

## Install

```bash
node --version   # Node 20+ (ESM)
npm install      # deps: @x402/fetch, @x402/evm, viem — all free
```

## Run it (mock mode — $0, no funding, no network)

```bash
# Legit token fixture (real USDC mainnet contract) -> LIST
node bin/desk.js review --fixture legit --mock

# Deliberately risky fixture (invented contract + risky code + bot-like handle) -> REJECT
node bin/desk.js review --fixture risky --mock

# Scripted conflicting-evidence case (clean audit, inconclusive social) -> REVIEW
node bin/desk.js review --fixture conflict --mock

# Your own candidate
node bin/desk.js review --contract 0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48 \
  --block 26427000 --name "USD Coin" --account VitalikButerin \
  --code-file ./code.sol --mock

# Verify a signal hash (re-derives keccak256 per the docs)
node bin/desk.js verify <signal-hash> --mock
```

Output: a JSON verdict summary on stdout, the memo at `evidence/<run-id>/memo.md` (+ `.html`), and the full ledger under `evidence/<run-id>/` with `runs.jsonl` appended.

## Run it (live mode — real paid calls, $0.06 per memo)

Live mode needs a **funded throwaway Sepolia wallet**. Cost: 6 × $0.01 = **$0.06 test USDC** per memo. Spend cap is $0.10 per payment (hard-coded in `src/telegraph.js`).

### Funding (verified working 2026-12-01 — escrow rail)

The node no longer offers Sepolia `exact`; the Sepolia option is the `escrow`
scheme. Fund once, then every call is an EIP-191 signature against the balance.

1. Get ≥ 0.05 Sepolia ETH for the throwaway wallet from the PoW faucet
   (`sepolia-faucet.pk910.de`) — mining + one captcha, no login.
2. Mint 10 test USDC and deposit 2.00 into escrow (approve + `depositUSDC` on
   the Diamond `0x72a70e949362670Bf8bceAd24eFC5b8f950aa08b`):
   ```bash
   node mint-usdc.mjs        # mints 10 test USDC to the throwaway wallet
   node deposit-escrow.mjs   # approves + deposits 2.00 USDC into escrow
   curl -s https://devnode.telegraphprotocol.com/v1/ledger/account/<wallet>  # check "available"
   ```
3. Run live (drop `--mock`):
   ```bash
   node bin/desk.js review --fixture legit
   node bin/desk.js verify <signal-hash>   # re-derives keccak, must match
   ```

Live evidence (2026-12-01): 3 fixtures × 5 paid intents via escrow, receipts +
signal hashes in `evidence/`; verdict REVIEW on all three because two routed
miners returned incomplete (null-verdict) answers — the desk refuses to LIST on
incomplete evidence by design. Mock mode demonstrates the full LIST / REVIEW /
REJECT range offline.

The throwaway key lives at `.secrets/throwaway-sepolia.key` (chmod 600, git-ignored). **Never put a real wallet key here, and never commit a key** — a pre-commit grep check is part of the workflow (see below).

## Costs per memo

| Mode | Cost |
|------|------|
| Mock | $0.00 |
| Live | $0.06 test USDC (6 × $0.01) + Sepolia gas for the one-time mint only |

## Fixtures

| Fixture | Contract | Expected verdict |
|---------|----------|------------------|
| `legit` | USDC mainnet `0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48`, block 26427000 | **LIST** |
| `risky` | Invented contract `0xDeaDbeefdEAdbeefdEadbEEFdeadbeEFdEaDbeeF`, selfdestruct/delegatecall code, bot-like handle | **REJECT** |
| `conflict` | Clean audit + clear sanctions, but inconclusive social + code "Comment" | **REVIEW** |

The `risky` and `conflict` fixtures are invented and labelled as such; they exercise the REJECT and REVIEW paths and accuse no real token or person.

## Failure cases (verified)

| Case | Result |
|------|--------|
| Invalid param (bad address, block −5, chain `solana`) | Refused **client-side before any payment** — exit code 3, `$0` charged. (The live node also returns HTTP 400 `invalid_params` before payment; verified by the spike: `spike/evidence/probes/body_FAIL_INVALID_PARAM.json`.) |
| Zero-balance wallet in live mode | x402 402 → signed → facilitator rejects → `$0` charged, reported as an error (spike proved this in 3,713 ms; see `spike/evidence/ONCHAIN_METRIC_VERIFY_GENERAL/`). |
| Any intent errors / times out | Verdict REVIEW (rule V5) — incomplete evidence never auto-LISTs. |
| Conflicting evidence | Verdict REVIEW (rule V6). |

## Tests

```bash
npm test            # unit tests: scoring, validation, memo generation
npm run test:live   # live smoke test — skipped unless TELEGRAPH_LIVE=1 and funded
```

## Limitations (honest)

- **Testnet only.** Sepolia test USDC; nothing here is a production guarantee.
- **Miner prose is claims, not facts.** Only the `scored` field per intent is on-chain verifiable.
- **Audit second opinion is untyped** — `SMART_CONTRACT_AUDIT_GENERAL` has no published schema (`request: null`, `response: null`); quoted, never parsed.
- **Narrow on-chain scope.** Balance at one block only — no holder concentration, total supply or liquidity checks. LIST means "no red flag found by these six checks", not "safe".
- **Node does not validate addresses** — the desk validates client-side before paying (a typo must never buy a meaningless answer).
- **Prize payout terms unverified** (no country list / payment-terms doc published as of Nov 16, 2026).

## Repo hygiene

Before every commit: `grep -r "0xb7Dc" --include="*.js" .` must return nothing sensitive, and:

```bash
grep -RInE '(0x)?[0-9a-fA-F]{64}' --exclude-dir=node_modules --exclude-dir=.git src bin test *.md | grep -v -i "signal\|hash\|memo" || true
git status --short   # .secrets/ and evidence/ must never appear
```

## Project layout

```
bin/desk.js            CLI (review / verify)
src/
  validate.js          client-side validation (before payment)
  intents.js           exact live intent names + params (from spike schemas)
  telegraph.js         x402 client + signal verification (keccak re-derivation)
  mock.js              mock mode: replayed 402 shapes, synthetic shaped results
  scoring.js           LIST / REVIEW / REJECT rules
  memo.js              signed memo generator (Markdown + HTML)
  evidence.js          evidence ledger writer
  fixtures.js          legit / risky / conflict fixtures
  desk.js              pipeline
test/                  node:test unit tests (+ live smoke, skipped by default)
spike/                 integration spike: live schemas, probe evidence, FINDINGS.md
```

## Try it in 10 minutes

1. `git clone https://github.com/rjrajput-web3/telegraph-listing-desk && cd telegraph-listing-desk`
2. `npm install`
3. `node bin/desk.js review --fixture legit --mock` → LIST memo in `evidence/`
4. `node bin/desk.js review --fixture risky --mock` → REJECT memo
5. Read `evidence/<run-id>/memo.md` — findings table, receipts, signal hashes, cost line, limitations.
6. For live paid calls, follow **Funding** above, then drop `--mock`.

Built for Telegraph Hackathon Season II (Apps & Agents, Mission 01 Exchange). MIT licensed.
