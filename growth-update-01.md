# Telegraph Listing Desk — Growth Update #1

**17 November 2026 · Telegraph Hackathon Season II — Apps & Agents track, Mission 01 Exchange**

## What I'm building

Exchange listing reviews are slow, opaque, and impossible to reproduce. An analyst reads a contract, checks a sanctions list, eyeballs a contributor's socials, and writes a memo from memory. Nobody can prove what evidence the decision rested on.

I'm building the **Telegraph Listing Desk**: an autonomous risk desk that takes a candidate token contract and a treasury wallet, buys six answers from Telegraph miners over x402, scores them with written-down rules, and emits a signed listing risk memo — **LIST / REVIEW / REJECT** — with a findings table, per-intent miner, receipt and signal hash, and a full evidence ledger for every run.

Repo: https://github.com/rjrajput-web3/telegraph-listing-desk (MIT)

## What works today

- The full pipeline runs end to end: input contract → client-side validation **before any payment** → six Telegraph intents in parallel → rule-based scoring → memo (Markdown + HTML) + evidence bundle.
- The six intents: security review, contract audit as a quoted second opinion, on-chain metric verification, sanctions screening, social bot detection, code review.
- Scoring is conservative by design: conflicting or uncertain evidence resolves to **REVIEW, never auto-LIST**. A sanctions match or an `Insecure` audit verdict is an automatic **REJECT**.
- Both fixtures run clean in mock mode: the legitimate token produces a **LIST** memo, the deliberately risky token produces a **REVIEW** memo (likely-bot contributor, code review requesting changes).
- Tests: 17 pass, 0 fail, 2 skipped (the skipped two are live-network smoke tests, skipped by design until the wallet is funded).
- Cost in live mode: **$0.06 per memo** — six intents at $0.01 each, Sepolia test USDC.

## Honest status: mock mode for now, live path wired

Development is running in mock mode, and I'm saying so plainly: **no live end-to-end paid memo has run yet.**

What is proven live: the x402 client talks to the real node — a dry run reached the payment facilitator, got the 402 challenge, signed, retried, and failed cleanly on zero balance. $0 was charged. Invalid parameters are rejected with a 400 before any payment. The live schemas for all six intents were fetched from the node.

What is still pending: funding the throwaway Sepolia test wallet. That needs one human captcha on a public faucet, then minting test USDC — after that, the same memos come back from live miners with real receipts and signal hashes. Nothing about the app changes; dropping `--mock` is the only difference.

## Try it

```bash
git clone https://github.com/rjrajput-web3/telegraph-listing-desk
cd telegraph-listing-desk
npm install
node bin/desk.js review --fixture legit --mock    # LIST memo
node bin/desk.js review --fixture risky --mock    # REVIEW memo
node bin/desk.js verify <signal-hash>             # re-verify a receipt
```

Mock mode costs $0 and takes under a minute. Every run lands in `evidence/` with its requests, responses, receipts and signal hashes.

## What's next

- **Nov 18–19:** fund the test wallet, run the first live paid memo, verify the receipt and signal hash end to end.
- **Nov 20:** community showcase — sharing progress and the live receipt.
- **Nov 21–24:** hardening and failure cases; Mission 14 (Web3 Native and DeFi) as a stretch if time allows.
- **Nov 25–27:** demo video — a real screen recording of the working desk.
- **Dec 1, 23:59 UTC:** entries close.

## An ask

If you clone the repo and reproduce a memo — in mock mode, it takes a minute — please open an issue or reply and say what happened. Independent reproduction is the strongest evidence a project like this can have, and I'd rather hear about a rough edge now than during judging.
