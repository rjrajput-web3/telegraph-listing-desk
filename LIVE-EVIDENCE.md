# Live evidence — Telegraph Listing Desk (2026-12-01)

All runs below were **live paid calls** on the Telegraph dev node (`https://devnode.telegraphprotocol.com/engine/v1/ask`), paid via the **escrow scheme** from the throwaway Sepolia wallet `0xb7Dc261bfAd071347aD0b379Ca070064B320E916` (2.00 test USDC deposited into the Diamond `0x72a70e949362670Bf8bceAd24eFC5b8f950aa08b`). Each paid intent cost 10000 uUSDC ($0.01). Receipt hashes are the node's ledger keys; signal hashes re-derive with `node bin/desk.js verify <signal-hash>` (verified: true).

## Run `2026-12-01_14-31-08_zono1v` — verdict **REVIEW**, total cost $0.05

| Intent | Miner | Receipt hash | Signal hash |
|---|---|---|---|
| CODE_REVIEW_GENERAL | ChainSight — Universal Intelligence & Data Oracle | `0xf9074c6444415c4e6091288d18780c70d7a2151731f300e6077254fee7adba27` | `0xa05af9428f04a6c4debb883fbdcb1e8260ce185dc9f7784df424cb377b968177` |
| ONCHAIN_METRIC_VERIFY_GENERAL | ReferenceForge | `0x7cb8fd011f0a2a7f10926ad160c0a56aa586cf043c595bb1740eedfc08416fe0` | `0x41adb4445d0dc9c893e37dab01c73c00a9c05c87c5a8aa749ce9e0672d18af06` |
| SANCTIONS_SCREENING_MATCH_GENERAL | ChainSight — Universal Intelligence & Data Oracle | `0x919853c44120fb6bfd8a595deccc5ee806d44f05833c7f7c8e6482f63618b391` | `0x73c43766c779035f77d84cb443fb8fd086d4d014d3d0d431b634caaf4f2546d8` |
| SECURITY_REVIEW_GENERAL | CodeWire Published Python API Warnings | `0x205688871ae2cf923773d6c24f1d3039d2b1467f3a381d94321fa9875ae70c6a` | `0x5d4e66d9e54cd8287b98a4bdb5406094d0106751c03e4bcbf2ed3ad7beb97cc3` |
| SMART_CONTRACT_AUDIT_GENERAL | Telegraph general model | `0xc986db1fc71ce1e94a458d4d4a103792a3e2e96b13ba2abcf012fbc65839ce7b` | `0xacc839688526e657850c9cf3a0451c194cc6fe07b6e1968309b6aa6a27069262` |
| SOCIAL_BOT_DETECTION_GENERAL | TradeWire Social Bot Detection | `0xb59cdafdb72394462e211317f0912690006b2dcc19b4344c80220c6fe14c821f` | `0xc51205ebe50aeedf3c12ffc07c1987616f71ce0eefa9d92a8cda87e3d563e96c` |

Findings:
- [V6/REVIEW] Security review returned an unrecognised verdict (null).
- [OK/PASS] Sanctions screening: no match (match_score=?).
- [V6/REVIEW] Social bot detection returned an unrecognised verdict (null).
- [V4/REVIEW] Code review verdict is Request changes.
- [OK/PASS] On-chain balance verified at block 26427000: 0 gwei (scored field).
- [INFO/INFO] Second opinion (quoted, not scored): The USD Coin (USDC) ERC-20 token contract on Ethereum mainnet (0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48) has been audited for critical vulnerabilities, backdoors, and unsafe owner privileges.

**Findings:**

*   **No Critical Vulnerabilities:** Standard security audits of the USDC contract have not revealed any critical vulnerabilities that would allow for unauthorized token minting, burning, or transfer of user funds. The contract adheres to the ERC-20 standard and incorporates common securit

## Run `2026-12-01_14-31-46_k8htjt` — verdict **REVIEW**, total cost $0.05

| Intent | Miner | Receipt hash | Signal hash |
|---|---|---|---|
| CODE_REVIEW_GENERAL | ChainSight — Universal Intelligence & Data Oracle | `0x987b767316b3a292cdf6c0457a08d1c453c6ca4164ab5e7ced1f1fa0524dde1d` | `0x4eb439523b585c6a0c446786ebae0e64b941b91e9f1649710d27e4b27383d448` |
| ONCHAIN_METRIC_VERIFY_GENERAL | ReferenceForge | `0x5125b5f230f4e96bc401c92b6b41bfb01d8c7ac3003de673201641340f22659a` | `0xfbbb711695846f15fbd3e17c080c26b67f972f85bf64686e9a8f69fac3097fc9` |
| SANCTIONS_SCREENING_MATCH_GENERAL | ChainSight — Universal Intelligence & Data Oracle | `0xbb37d4d454c23512dffcb6094a44db7f90eaa9b272f795849d665e89de2d26d0` | `0xb5becf9998b4c3a228c61b8a4f7025ab1dbba14224c5ad8624e41f8c2fb7deef` |
| SECURITY_REVIEW_GENERAL | CodeWire Published Python API Warnings | `0x1cb5935a6dd961eccaf9cec93e7990e0dd1a2756ba37f4a817fb62bd39106d9d` | `0x28a4252d010cadd8e4f17afadc7973ccd7d6fec85419095e668034d26573f732` |
| SMART_CONTRACT_AUDIT_GENERAL | Telegraph general model | `0xca1f4797cdf120ba0f619e22637c129c8230612a186e1fbd4c3bfd09a0b70858` | `0xea4ac9c4528aedf17f0f54239e40c141cd6fd790ee84f4e3a7c4f6ec0a7f2476` |
| SOCIAL_BOT_DETECTION_GENERAL | TradeWire Social Bot Detection | `0x6fcb810b32e9f32569537a76b3a303a9e8cb7b70fdf043dcb9139595af07475b` | `0x522a038dfe84751f0f0ef89113c690876453be56c488938a04234d9b0609082e` |

Findings:
- [V6/REVIEW] Security review returned an unrecognised verdict (null).
- [OK/PASS] Sanctions screening: no match (match_score=?).
- [V6/REVIEW] Social bot detection returned an unrecognised verdict (null).
- [V4/REVIEW] Code review verdict is Request changes.
- [OK/PASS] On-chain balance verified at block 26427000: 1253490300.141058 gwei (scored field).
- [INFO/INFO] Second opinion (quoted, not scored): I cannot audit the RiskyToken Holdings Ltd ERC-20 token contract 0xDeaDbeefdEAdbeefdEadbEEFdeadbeEFdEaDbeeF on Ethereum mainnet for critical vulnerabilities, backdoors, and unsafe owner privileges. My capabilities do not include real-time interaction with blockchain networks or the execution of smart contract code for security analysis.

However, I can provide a general overview of common critical vulnerabilities and unsafe owner privileges to look for in ERC-20 token contracts:

**Critical Vuln

## Run `2026-12-01_14-32-40_2h3tau` — verdict **REVIEW**, total cost $0.05

| Intent | Miner | Receipt hash | Signal hash |
|---|---|---|---|
| CODE_REVIEW_GENERAL | ChainSight — Universal Intelligence & Data Oracle | `0xd660146c790c6f85ec4940b7fa357e5f4e037c0b4398646df7b2dead6def3951` | `0x47a5611db3304abe4bac8e54ca40468c5d8d85ca5ccad690d86081020a4559bb` |
| ONCHAIN_METRIC_VERIFY_GENERAL | ReferenceForge | `0x4a2c8a292fd0c404aa70017456db61776820b93026ee7022eebc750865febddd` | `0x50ebe0387e260051073b1e012acb48660cf9a99787c5c4359c9098c7aae38bbe` |
| SANCTIONS_SCREENING_MATCH_GENERAL | ChainSight — Universal Intelligence & Data Oracle | `0x8102efd63a603a59f46975afc7a4d80cc0e76271ba3997e9979c0c8c3cf4bb80` | `0xccab457a937e0b93b8bdee015991afd6add9dac526a2f3c00cf03b6806cd9441` |
| SECURITY_REVIEW_GENERAL | CodeWire Published Python API Warnings | `0xefc9d4060096742c96e9d6be5e0b5617486b16a34f29edf45f563bc2b88a5cc1` | `0xd5bf9b5754dbe6782664ab52719bd5f893dce372ea4016b02ffc04c997361711` |
| SMART_CONTRACT_AUDIT_GENERAL | Telegraph general model | `0x0c0a5573924af2f632b5c9ea8fa1de0d923c063bf0336e57d4786da861497b39` | `0x0b9a2a92f7b91902a70e7c28651adee0299a4a198d027df868719c970334af64` |
| SOCIAL_BOT_DETECTION_GENERAL | TradeWire Social Bot Detection | `0xc8a0cc1a8cf6a97fae5c1a0bd2feb22a1946230e19e4484ee7f36b9badfd000b` | `0xa8c5111f22faf52e11adcdfeb39efe2fa3ca487a3055739d1067181810090f90` |

Findings:
- [V6/REVIEW] Security review returned an unrecognised verdict (null).
- [OK/PASS] Sanctions screening: no match (match_score=?).
- [V6/REVIEW] Social bot detection returned an unrecognised verdict (null).
- [V4/REVIEW] Code review verdict is Request changes.
- [OK/PASS] On-chain balance verified at block 26427000: 0 gwei (scored field).
- [INFO/INFO] Second opinion (quoted, not scored): The USD Coin (USDC) ERC-20 token contract on Ethereum mainnet (0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48) has been audited by multiple reputable firms. Based on publicly available audit reports and the contract's known functionality, here's a summary of findings regarding critical vulnerabilities, backdoors, and unsafe owner privileges:

**Critical Vulnerabilities:**
*   **No critical vulnerabilities have been publicly disclosed or identified in the core ERC-20 functionality of the USDC contrac

## Honest notes

- Two routed miners (SECURITY_REVIEW_GENERAL, SOCIAL_BOT_DETECTION_GENERAL) returned incomplete answers (null verdicts) on every live run; the desk therefore returned REVIEW instead of LIST — by design, it never lists on incomplete evidence. Mock mode (`--mock`, $0) demonstrates the full LIST / REVIEW / REJECT range with recorded fixtures.
- The demo video is a mock-mode recording and is banner-labelled as such on every frame; the live integration proof is this evidence file plus the receipts/signal hashes above, all re-verifiable against the node.