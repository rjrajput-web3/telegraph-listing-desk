# Telegraph Hackathon Season II — Integration Spike: FINDINGS

Date: 2026-11-16 (IST). Node: `https://devnode.telegraphprotocol.com`. All work in `~/workspace/telegraph/spike/`.
**Verdict: CONDITIONAL GO — integration shape proven, paid execution BLOCKED on funding (see §5). No paid request was made; $0.00 spent; $0.00 charged.**

## 1. Wallet + funding status

| Item | Value |
|---|---|
| Throwaway Sepolia wallet (public) | `0xb7Dc261bfAd071347aD0b379Ca070064B320E916` |
| Private key | `~/workspace/telegraph/.secrets/throwaway-sepolia.key` (chmod 600, dir chmod 700). Verified: `cast wallet address --private-key` returns the same address. Never in any report/log/repo. |
| Sepolia ETH balance | **0** (verified via publicnode RPC) |
| Test USDC balance (`0xcc194e1a843B658526D0D5C431f670028582Ae17`) | **0** (mint never attempted — needs ETH for gas) |
| Telegraph escrow `effectiveBalance` (Diamond `0x3624EB012B5E998BB57B6bE6C9Cfc9c4bc5eb99b`) | **0** |
| Total spent | **$0.00** (testnet only; no real money anywhere) |

### Faucet attempts (all free, no-login routes tried; all blocked — no payment, no captcha bypass attempted)
1. **Anjoman dashboard faucet** (`anjoman.ai/dashboard/faucet`) — **sign-in required**: page reads "Sign in to see the faucet." No login available to this agent; route stopped, not forced.
2. **PoW faucet** (`sepolia-faucet.pk910.de`) — **captcha gate**: live config confirms faucet funded (~7,375 SepETH wallet balance, min claim 0.05 ETH, max 2.5 ETH, PoW algo cryptonight, difficulty 11). But `POST /api/startSession` returns `{"status":"failed","failedCode":"INVALID_CAPTCHA","failedReason":"captcha check failed: captcha token missing"}`. Its captcha module is `requiredForStart: true` (custom JS captcha from `faucets.pk910.de/captcha/captchaScript.php`). A session cannot be started without a human-solved captcha token; mining cannot begin. Not bypassed.
3. **Chainlink faucet** (`faucets.chain.link/sepolia`) — **wallet-connect required** (MetaMask / WalletConnect / Coinbase Wallet in a browser). No CLI route.
4. **Circle faucet** (`faucet.circle.com`) — "no account required" but the page **uses reCAPTCHA**. No CLI route.

**Unblocker (exact):** a human solves ONE captcha on the pk910 PoW faucet (or signs in to the Anjoman faucet), mines ~0.05 ETH (min claim), then run: `cast send 0xcc194e1a843B658526D0D5C431f670028582Ae17 "mint(address,uint256)" 0xb7Dc261bfAd071347aD0b379Ca070064B320E916 10000000 --rpc-url https://ethereum-sepolia-rpc.publicnode.com --private-key <key-in-file>`. After that, `node ask.mjs` in `spike/client/` runs each paid call as-is. Note: x402 payment itself needs no ETH (off-chain EIP-712 signature; facilitator submits) — only the USDC mint needs gas.

## 2. Live schemas (fetched 2026-11-16 ~11:20 UTC, `GET /engine/v1/intents/{name}`; full JSON in `evidence/*.schema.json`)

| Intent | Class | Miners | request.params | response.fields |
|---|---|---|---|---|
| `SMART_CONTRACT_AUDIT_GENERAL` | judgment | 18 | **NONE — `request: null`, `response: null`, `onchain.ready: false`, reason "the intent has no response format"** | none published |
| `ONCHAIN_METRIC_VERIFY_GENERAL` | deterministic | 44 | `address` string **required** ("Wallet address"); `block` integer **required** (0–1e12, "Block number to read the balance at"); `chain` enum, default `ethereum` (allowed: ethereum, polygon, arbitrum); `metric` enum, default `balance` (allowed: balance, tx_count) | `balance_gwei` number, scored, 0–1e20, 6 decimals; `address` string (off-chain); `block` string (off-chain); `chain` string (off-chain); `tx_count` integer (off-chain) |
| `SANCTIONS_SCREENING_MATCH_GENERAL` | judgment | 28 | `name` string **required** ("Person or entity name") | `name` string (off-chain); `matched` bool, **scored** (true: true/yes/match/matched/1; false: false/no/0/no match/not matched/clear); `matches` list (off-chain); `lists` list (off-chain); `match_score` number 0–1, 6 decimals (off-chain) |
| `SOCIAL_BOT_DETECTION_GENERAL` | judgment | 16 | `account` string **required** ("Account or handle") | `account` string (off-chain); `verdict` enum, processed (bot / likely_bot / inconclusive / likely_human / human); `bot_score` number 0–1, 6 decimals (off-chain); `signals` list (off-chain) |
| `CODE_REVIEW_GENERAL` | judgment | 18 | `code` string **required** ("The code to review, or a link to the change") | `verdict` enum, processed (Approve / Request changes / Comment); `findings` list (off-chain); `summary` string (off-chain) |
| `SECURITY_REVIEW_GENERAL` (fallback, fetched extra) | judgment | 32 | `target` string **required** ("Code, package, contract or site to review") | `verdict` enum, processed (Secure / Needs changes / Insecure); `vulnerability_count` number, scored, 0–100000; `issues` list (off-chain); `summary` string (off-chain) |

### Schema surprises (builder must handle)
1. **`SMART_CONTRACT_AUDIT_GENERAL` has NO usable typed schema** despite 18 miners — the flagship audit intent cannot be called with typed `params`. The docs say exactly this case: "If the intent you need has no published schema, ask the team in Discord with its exact name before building a typed or on-chain integration." It is NOT dead, though: a **query-only** request (`{"intent":"SMART_CONTRACT_AUDIT_GENERAL","query":"Audit the USDC ERC-20 contract …"}`) was **accepted for payment (HTTP 402, $0.01)** — see §3. So the desk can call it via `query`, but the result shape is untyped/unpredictable; treat its result as free-form and do not parse it as a typed audit.
2. **No intent takes a token contract address as a typed param.** The on-chain metric intent takes a *wallet* address + block, not a contract. There is no typed "token holder concentration / total supply" param in these five. `TOKEN_TOTAL_SUPPLY_VERIFY_GENERAL` (24 miners) and `TOKEN_HOLDER_COUNT_GENERAL` exist as separate intents — check their schemas if the desk needs them.
3. **On-chain request slots cap strings at 256 bytes** (`onchain.request[].max_bytes: 256`). Keep `code` / `target` / `name` short if the on-chain path is ever used; the HTTP typed path accepted longer values in validation (not length-tested beyond the probe payloads).
4. **Only one field per intent is `scored`** (the on-chain verifiable one: `balance_gwei`, `matched`, `vulnerability_count`; `verdict` fields are `processed`, not scored). Everything else is off-chain prose/lists — the memo must cite them as miner claims, not verified facts.
5. **`address` format is NOT validated**: the failure probe sent `"address":"not-an-address"` and the node only complained about `block` and `chain`. The desk must validate addresses client-side before paying, or a typo silently buys a meaningless answer.

## 3. Live results — unpaid 402 probes (no payment possible, $0 charged)

Fixture token: **USDC, Ethereum mainnet `0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48`**, balance read at mainnet block **26427000** (live head at probe time: 26427274; Sepolia head 12147017). All probes `POST /engine/v1/ask`, full bodies + headers in `evidence/probes/`.

| Intent | Request (params) | HTTP | Price quoted | Notes |
|---|---|---|---|---|
| `ONCHAIN_METRIC_VERIFY_GENERAL` | address=USDC contract, block=26427000, chain=ethereum, metric=balance | **402** | $0.01 | Params passed validation (402 = valid, payment only missing). Decoded `PAYMENT-REQUIRED` header saved as `evidence/probes/x402-challenge-decoded.json`. |
| `SANCTIONS_SCREENING_MATCH_GENERAL` | name="Ada Lovelace" | **402** | $0.01 | Validated. |
| `SOCIAL_BOT_DETECTION_GENERAL` | account="VitalikButerin" | **402** | $0.01 | Validated. |
| `CODE_REVIEW_GENERAL` | code=short Solidity `transfer` snippet | **402** | $0.01 | Validated. |
| `SECURITY_REVIEW_GENERAL` | target="ERC-20 token contract 0xA0b8… (USDC) on Ethereum mainnet" | **402** | $0.01 | Validated — usable typed substitute for the audit slot. |
| `SMART_CONTRACT_AUDIT_GENERAL` | **query-only** (no params): "Audit the USDC ERC-20 contract … for critical vulnerabilities" | **402** | $0.01 | Query path accepted despite null schema. Result shape unknown until a paid call returns. |

**x402 challenge (decoded, identical across intents):** x402 v2; `exact` Sepolia `eip155:11155111`, asset `0xcc194e1a843B658526D0D5C431f670028582Ae17`, amount `10000` (= $0.01), payTo `0x3624EB012B5E998BB57B6bE6C9Cfc9c4bc5eb99b`, maxTimeout 60s, extra `{name:"USD Coin", version:"2"}`; plus Base Sepolia (`0x036CbD53842c5426634e7929541eC2318f3dCF7e` → `0xC0A3FB6d3F1f4B54617d29ffbdA4663Af5F96e2e`) and Solana devnet options, and an `escrow` scheme (EIP-191 personal_sign, deposit via `EscrowFacet.depositUSDC`). Matches the docs exactly.

**x402 client end-to-end (unpaid):** `spike/client/ask.mjs` (docs pattern, `@x402/fetch` + `@x402/evm` + `viem`, Node v24.22.1, spend cap $0.10/payment) ran against the live node for `ONCHAIN_METRIC_VERIFY_GENERAL`: it received the 402, built the payment, and the node answered **402 again in 3,713 ms** — the facilitator rejects a zero-balance authorization, so **$0 was spent and nothing was charged**. Saved in `evidence/ONCHAIN_METRIC_VERIFY_GENERAL/` (`request.json`, `response.json`, `meta.json`). This proves the full client path (402 → sign → retry → facilitator verdict) works; only funding is missing.

**NOT done (blocked on funding, not attempted):** the 5 paid calls, receipts (`x-telegraph-receipt`), `signal_hash` values, miner names, latencies, and `GET /engine/v1/signal/{hash}` re-derivation. The re-derive command (docs) is recorded for the builder:
`curl -s "https://devnode.telegraphprotocol.com/engine/v1/signal/$H" > signal.json; jq -cjS '.payload | if .wallet_address then .wallet_address |= ascii_downcase else . end' signal.json | sed -e 's/</\\u003c/g' -e 's/>/\\u003e/g' -e 's/&/\\u0026/g' | cast keccak` — must print the same hash.

## 4. Failure case (verified, $0 charged)

`POST /engine/v1/ask` with `{"intent":"ONCHAIN_METRIC_VERIFY_GENERAL","params":{"address":"not-an-address","block":-5,"chain":"solana","metric":"balance"}}` → **HTTP 400, before any payment**:
```json
{"error":"invalid_params","intent":"ONCHAIN_METRIC_VERIFY_GENERAL","message":"block: -5 is outside 0 to 1e+12; chain: \"solana\" is not one of ethereum, polygon, arbitrum","problems":[{"param":"block","code":"range","message":"block: -5 is outside 0 to 1e+12"},{"param":"chain","code":"enum","message":"chain: \"solana\" is not one of ethereum, polygon, arbitrum"}],"schema_version":1}
```
Full body: `evidence/probes/body_FAIL_INVALID_PARAM.json`. Second failure probe: unknown intent with no query → **HTTP 400** `{"error":"invalid request body","intent":"NO_SUCH_INTENT_XYZ","message":"query is required: intent NO_SUCH_INTENT_XYZ has no input schema"}` (`body_FAIL_UNKNOWN_INTENT.json`). Both confirm: invalid input is refused before payment, $0 charged — the failure case the app needs is real and reproducible.

## 5. GO / NO-GO

**GO for the full build — with two design changes and one funding unblocker:**
1. **Design change A (audit slot):** do NOT build the audit step as a typed `SMART_CONTRACT_AUDIT_GENERAL` call — it has no schema. Use `SECURITY_REVIEW_GENERAL` (typed: `target` → verdict Secure/Needs changes/Insecure + vulnerability_count + issues) as the typed audit signal, and optionally add `SMART_CONTRACT_AUDIT_GENERAL` via **query-only** as a free-form second opinion whose result is quoted, not parsed.
2. **Design change B (validation):** validate `address` (and all params) client-side before paying — the node does not validate address format.
3. **Funding unblocker (one human step):** solve one captcha on the pk910 PoW faucet (or sign in to Anjoman) → mine ≥0.05 Sepolia ETH → mint 10 test USDC to the throwaway wallet above → re-run `spike/client/ask.mjs` per intent. Expected paid cost: 5 × $0.01 = **$0.05 test USDC** (6 calls incl. the SECURITY_REVIEW substitute = $0.06). No other blocker found: node live, all 5 intents + substitute validate and price at $0.01, x402 client path proven to the facilitator, failure case proven at $0.

## 6. Evidence index

- `evidence/*.schema.json` — raw live intent schemas (5 target + `SECURITY_REVIEW_GENERAL`).
- `evidence/probes/` — `probe.sh`, per-intent `headers_*.txt` / `body_*.json` / `status_*.txt`, decoded `x402-challenge-decoded.json`, failure-case bodies.
- `evidence/ONCHAIN_METRIC_VERIFY_GENERAL/` — `request.json`, `response.json` (402), `meta.json` from the live x402 client run.
- `client/ask.mjs` + `client/package.json` — runnable paid-call client (needs `EVM_PRIVATE_KEY` from the key file; deps installed).
- `../.secrets/throwaway-sepolia.key` — private key, chmod 600 (NOT in this repo listing beyond its path).
