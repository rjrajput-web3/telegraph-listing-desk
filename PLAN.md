# Telegraph Hackathon Season II — Build Plan (Coordinator)
**Track:** Apps & Agents ($3,000) · **Solo** · **Deadline:** Dec 1, 2026 23:59 UTC · **Started:** Nov 16, 2026
**Project:** Telegraph Listing Desk — autonomous token-listing risk desk (Mission 01 Exchange, Route 1)
**Status:** PLAN + integration spike dispatched (Nov 16). Payout path UNVERIFIED (no country list / payment-terms doc) — build proceeds anyway per Rohit's order; keep watching for the doc in parallel.

## Why this mission
- Mission 01 Exchange is the worked example on the official site (how-it-works walks through it exactly).
- Route 1 "Autonomous listing review" is a crisp, demonstrable outcome: candidate contract + treasury wallet in → LIST / REVIEW / REJECT memo out, with evidence + receipts + cost line.
- Live node verified Nov 16: all 5 needed Intents exist with miners (see below). No other mission is this well-specified.

## The 15 missions (official, hackathon.telegraphprotocol.com/missions)
1. Exchange — autonomous listings desk (contract audit, contributor authenticity, holder concentration, sanctions exposure; signed listing risk memo). **← PICKED**
2. Stablecoin — agent fleet, expense ledger, compliance proof, vault borrow/spend/earn/repay.
3. Institutional Markets — private-asset mark, autonomous issuance desk, pre-trade diligence.
4. Legal — regulatory monitoring, five-jurisdiction diligence pack, agent negotiation.
5. Conflict Intelligence — escalation score, media forensics, cross-rates/FX/energy mapping.
6. Resources and Agriculture — days-to-impact per site, destocking clock, yield forecast.
7. Consumer Platform — model pays for what it doesn't know, camera-lens realness verdict, marketplace verification.
8. Commodities — P&L per unit of intelligence, cargo/counterparty provenance, live price discovery.
9. Personal Agent — wallet+market heartbeat loop, assistant-as-miner, task-swap settlement.
10. Model Economy — cost-per-verified-answer leaderboard, supply-chain verification per commit, coding agent buys answers.
11. Autonomous Systems — intelligence budget across machines, robot self-check, mid-task skill purchase.
12. Mining and Power — per-megawatt allocation agent, SLA verification, curtailment receipt.
13. Asset Management — open research with priced inputs, index rebalancing receipts, daily holdings proof.
14. Web3 Native and DeFi — sniper buys bytecode/drainer analysis, conditional escrow, bug bounty to the machine. **← STRETCH (shares audit/on-chain intents with Mission 01; second distinct outcome if time allows)**
15. Consumer Automation — verified disruption report + refund claim, browser agent waits for proof of stock.

## Live integration facts (verified Nov 16 from docs + live node)
- Node: `https://devnode.telegraphprotocol.com` · Engine: `POST /engine/v1/ask` · Intents list: `GET /engine/v1/intents` (136 intents, all with miners).
- Payment: x402, **$0.01 per request**, Ethereum Sepolia test USDC (mintable free: `cast send 0xcc194e1a843B658526D0D5C431f670028582Ae17 "mint(address,uint256)" <addr> 10000000 --rpc-url https://ethereum-sepolia-rpc.publicnode.com`). Sepolia ETH for gas from a public faucet (Anjoman dashboard faucet first, then PoW faucet sepolia-faucet.pk910.de — no login).
- Client: `@x402/fetch` + `@x402/evm` + `viem`, Node 20+. Docs give a copy-paste `ask.mjs`. Spend controls: max $0.10/payment.
- Receipts: `x-telegraph-receipt` header (base64 JSON) + `signal_hash`; verify via `GET /engine/v1/signal/{hash}` (re-derive keccak256).
- **CRITICAL naming:** live canonical names carry a `_GENERAL` suffix. Use the EXACT live `intent_name` + `request.params` from `GET /engine/v1/intents/{name}` — never guess. A 200 with null schema = not a working Intent.
- Live Intents for the desk (miner counts, Nov 16): `SMART_CONTRACT_AUDIT_GENERAL` (18) · `ONCHAIN_METRIC_VERIFY_GENERAL` (44) · `SANCTIONS_SCREENING_MATCH_GENERAL` (28) · `SOCIAL_BOT_DETECTION_GENERAL` (16) · `CODE_REVIEW_GENERAL` (18). Extras: `SECURITY_REVIEW_GENERAL` (32) · `TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL` (24).

## Architecture
```
telegraph-listing-desk/            (public GitHub repo rjrajput-web3/telegraph-listing-desk, MIT)
  package.json                    Node 20+, ESM, deps: @x402/fetch, @x402/evm, viem
  src/
    telegraph.js                  x402 client: 402 → sign → retry; returns {response, receipt, signal_hash}
    intents.js                    live schema loader (GET /engine/v1/intents/{name}); validates params
    desk.js                       review pipeline: 5 intents in parallel → scoring → verdict
    memo.js                       signed memo generator (Markdown + HTML): findings, evidence, receipts, cost
    evidence.js                   run ledger: evidence/<run-id>/{request,response,receipt,signal}.json + runs.jsonl
    fixtures.js                   legitimate token + deliberately risky token fixtures
  bin/desk.js                     CLI: review <contract> [--wallet <addr>] [--out <dir>] [--fixture legit|risky]
  test/                           unit + live-smoke (live tests only with --live flag; never in CI by default)
  evidence/                       captured real runs (receipts, signal hashes, costs, latencies)
  README.md                       what it is, how to run, costs, limitations, how to try it
  COMMERCIAL.md                   5-question commercial summary (buyer, frequency, problem, cost, path)
  .env.example                    THROWAWAY wallet only; keys NEVER committed
```
**Flow per review:** input contract (+treasury wallet) → 5 parallel paid Telegraph requests ($0.05 total) → per-intent result + miner + receipt + signal_hash → rule-based scoring (each finding must cite traceable evidence; uncertain/conflicting → REVIEW, never auto-LIST) → verdict LIST / REVIEW / REJECT → memo with cost line ($0.05 + latency) → evidence bundle saved.
**Failure cases (required by rules):** invalid param (400 before payment, $0), unavailable block / miner timeout (payment credited to escrow, never charged), conflicting sources → REVIEW, uncertain screening → never labelled safe.

## Scoring the entry (judging /100 — target ≥85)
- Technical 35 (min 24): real working app, clean architecture, error handling, spending limits, testnet labelled honestly.
- Commercial 25: clear buyer (exchange listings desk), real problem, $0.05/decision cost, believable adoption path (COMMERCIAL.md).
- Adoption 10: honest — new app, scored on evidence it has (demo + reproducible runs).
- Integration 5: genuine autonomous machine-to-machine purchase via Telegraph flow, receipts + signal hashes.
- Reproducibility 5: README + fixtures + one-command run + failure cases.
- Growth 20: 3+ public updates on separate dates + tutorial + independent-developer activation evidence (see below).

## Timeline (all IST-aware; deadline Dec 1, 23:59 UTC = Dec 2, 05:29 IST)
- Nov 16: plan + integration spike (live schemas, wallet, funding, 1 paid call per intent).
- Nov 17: app build starts; public update #1 (problem intro + mission pick + first 402).
- Nov 18–19: app end-to-end (memo on both fixtures); update #2 (first paid request + receipt verification).
- Nov 20: community showcase — share progress (Discord/community step, flag if Rohit needed).
- Nov 21–24: hardening, failure cases, Mission 14 stretch if time; update #3 (working demo + tutorial).
- Nov 25–27: demo video recorded + verified (2–5 min, real screen recording, neural VO, −14 to −16 LUFS) — spec below.
- Nov 28–30: final submission via Rohit's device browser (H2 form — opens later per mission issue); buffer for fixes.
- Dec 1: deadline. Dec 2–8: judging. Dec 9+: provisional results + 72h appeal.

## Demo video spec — LOCKED (parent order 2026-11-16 ~17:01 IST; applies to THIS build's demo only, do NOT re-render old files)
- **Format:** real 1920×1080 30 fps Playwright screen recording (`deviceScaleFactor: 2`) of the working integration — the actual CLI + memo + receipts on screen. No slideshows, no still-image-led segments.
- **Hook:** 0–3 s — title/question + motion in the first 3 seconds; never a slow story setup, never a static cover as opener. If the first frame is >25% empty space, recompose.
- **VO:** edge-tts neural only (gTTS banned, piper never the default); one idea per shot; **≤30 words per shot**; ~150 words/min max; −14 to −16 LUFS. Verify the voice pipeline with a real synthesis test (non-zero output) before rendering.
- **Audio:** STEREO end-to-end — verify channels=2 on VO, music bed AND final mix; if any input is mono, upmix explicitly (`-ac 2` / `pan=stereo|c0=c0|c1=c0`) BEFORE mixing — never let `amix` silently collapse a stereo bed to mono. Final encode AAC, 48 kHz, stereo. Two-pass loudnorm to −15 LUFS; TP ≤ −1.5 dBTP (hard fail); LRA ≥ 6 LU (if <4 LU, back off the limiter, don't normalise harder).
- **Music/SFX:** real licensed track only (Mixkit / Pixabay / YouTube Audio Library), ducked −22 dB. Real designed SFX synced to cuts (whoosh on cut, pop on CTA). Synthesised sine-pad beds and pink-noise/sine-blip synth SFX are BANNED.
- **Captions:** separate `.SRT` sidecar is the STRICT default — zero burned-in center captions. On-screen UI callouts/labels are allowed (and wanted) — they are NOT subtitle captions.
- **Cut cadence:** storyboard with a written cut list BEFORE animating; a visual/camera/animation cut at least every 3–4 s — NO gap over 4 s, no exceptions. Real mouse movement + real clicks, continuous scroll (no hard cuts), full-bleed browser frame, sample-data banner + disclaimers on screen.
- **PRE-DELIVERY GATES — ALL 10 MUST PASS before the submission is finalised (base config §§4–10, full commands in `~/workspace/video-production-base-config.md` §10; audit evidence in `~/workspace/video-studio/video-self-audit-2026-11-16.md`):**
  1. Specs: duration / 1920×1080 / 30 fps / channels=2 (`ffprobe`).
  2. Loudness: integrated −14..−16 LUFS, TP ≤ −1.5 dBTP, LRA ≥ 6 (`loudnorm` print).
  3. Dead air: no silence ≥0.5 s except a deliberate trailing tail ≤1 s (`silencedetect` −40 dB).
  4. Cut cadence: list cuts; FAIL if any gap >4 s (`select='gt(scene,0.15)'`).
  5. VO coverage: faster-whisper transcription of the final encode, diffed against script/SRT.
  6. Named frame checklist (§8) on frames at 00:02, mid, end at 100% zoom — (a) nothing clipped at any edge, (b) no dead band/empty area >25% of frame, (c) every word readable at phone size, (d) captions visible where the script says, (e) no placeholder/fake UI text, (f) subject fills the frame.
  7. Stereo check: `ffprobe` channels == 2 on the final mix.
  8. Real music/SFX check: no synthesised beds or synth SFX.
  9. No-slideshow check: every segment has real motion or a cut.
  10. Master protection: final file + `.SRT` saved in `renders/`, no `*-broken*` / `*-v1` / `*-v2` files beside it; masters are NEVER trashed in cleanups.
- **If ANY gate fails, fix the video first — never submit a failing video.** Video step runs Nov 25–27, after the app is end-to-end verified; it needs the live paid run (funded) or an honest mock-labelled recording — never present mock output as a live paid purchase.

## Growth plan (20 points) — public updates, X posts are Rohit's step
- Update #1 (Nov 17): problem intro — listing desks are slow/opaque; building an autonomous desk on Telegraph; mission pick. (X thread draft in growth/.)
- Update #2 (Nov 19–20): first paid Telegraph request — the 402, the $0.01 payment, receipt + signal-hash verification, honest cost.
- Update #3 (Nov 24–25): working demo — memo on legit vs risky token, tutorial link, invite for independent devs to reproduce (README steps).
- Tutorial: README "Try it in 10 minutes" + a short walkthrough post. Tag @Telegraphprotoc on X; link docs/repo/mission. Disclose hackathon participation + prize incentive.
- Activation evidence to chase: an independent dev reproducing a request (GitHub issue / Discord reply / X reply) — strongest proof; a star/watch alone does not count.

## Submission checklist (H2 website form — device browser only, parked)
- [ ] Register on H2 website (track: Apps & Agents, mission: Exchange) — Rohit's device browser.
- [ ] Star github.com/telegraphprotocol/bounties (via gh CLI as rjrajput-web3; record username).
- [ ] Project details + working/reviewer-access link + GitHub username that starred the repo.
- [ ] 2–5 min demo video (screen recording; real input, result, Telegraph integration).
- [ ] How-to-run instructions (README).
- [ ] Evidence: real receipts, requests, accounting, signal hashes, costs, latencies, failure case.
- [ ] Short public summary + links to the 3 updates, tutorial, independent-dev evidence.
- [ ] Showcase permission choices (what may be shared publicly; buyer introductions yes/no).
- [ ] 5-question commercial summary (COMMERCIAL.md).

## Hard boundaries (never break)
- $0 upfront: testnet only; test USDC minted free; Sepolia ETH from free faucets only. No deposits, no card, no paid tooling.
- Throwaway Sepolia wallet ONLY (fresh keypair, chmod-600 file under .secrets/, never in chat/git/logs; save + public-key-verify before use). Never touch Rohit's real wallets or keys.
- No pre-earning KYC, no live interview, no passwords/private keys.
- No form submission from the cloud browser — H2 registration + final submission go through Rohit's device browser only.
- Honest labelling everywhere: testnet results labelled testnet; no fake adoption; no bought engagement; no manufactured requests.

## Open watch items
- Prize-payment terms document (country list + payout rail): still unpublished as of Nov 16. Re-check the official site every 2–3 days; if it appears, verify India eligibility + payout method immediately and report.
- H2 final submission form: "opens later" per mission issue (Nov 15 note). Check https://anjoman.ai/dashboard/hackathon status before Nov 28.
- Nov 20 community showcase: confirm format/where to share (Discord) when the spike lands.

## Spike results (verified Nov 16, 2026 — FINDINGS.md)
**Verdict: CONDITIONAL GO.** Integration shape proven end-to-end to the payment facilitator; NO paid request was possible (wallet unfunded, $0.00 spent).
- Wallet: throwaway Sepolia `0xb7Dc261bfAd071347aD0b379Ca070064B320E916`, key chmod 600 in `.secrets/` (never in chat/git). Balances: 0 ETH, 0 test USDC, 0 escrow.
- Schemas fetched live for all 5 intents + substitute. **SMART_CONTRACT_AUDIT_GENERAL has NO schema** (`request: null`, `response: null`) — accepts query-only requests (402, $0.01) but result shape is untyped. **Substitute: SECURITY_REVIEW_GENERAL** (32 miners, typed `target` → verdict Secure/Needs changes/Insecure + vulnerability_count, scored).
- All intents validate + price at exactly $0.01 (unpaid 402 probes; x402 v2 challenge decoded: Sepolia asset 0xcc194e1a843B658526D0D5C431f670028582Ae17, amount 10000, payTo 0x3624EB012B5E998BB57B6bE6C9Cfc9c4bc5eb99b).
- x402 client proven to the facilitator: 402 → signed → retry → rejected (zero balance), 3,713 ms, $0 charged. Failure case verified at $0: invalid params → HTTP 400 invalid_params (before payment).
- **Funding BLOCKED (human step):** Anjoman faucet needs sign-in; pk910 PoW faucet needs a human-solved captcha (INVALID_CAPTCHA, captcha requiredForStart); Chainlink needs wallet-connect; Circle uses reCAPTCHA. Exact unblocker: one human captcha on pk910 (or Anjoman sign-in) → mine ≥0.05 Sepolia ETH → mint 10 test USDC → re-run spike/client/ask.mjs. x402 payment itself needs no ETH (off-chain EIP-712; facilitator submits) — only the USDC mint needs gas.
- Fixture: USDC mainnet 0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48, block 26427000.
- **Design change A (audit slot):** SECURITY_REVIEW_GENERAL typed + SMART_CONTRACT_AUDIT_GENERAL query-only as quoted second opinion (never parsed as typed).
- **Design change B (validation):** validate addresses + all params client-side before paying — the node does NOT validate address format.
- **Design change C (evidence honesty):** only one field per intent is `scored`; the rest is miner prose — memo cites it as claims, not verified facts.
- Build proceeds in MOCK MODE (recorded 402 challenges + live schema shapes) with the live x402 path wired in; swap to real paid calls the moment funding lands. Builder dispatched Nov 16.
