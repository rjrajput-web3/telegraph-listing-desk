// Live intent definitions — EXACT names + request.params from the live node,
// fetched 2026-11-16 via GET /engine/v1/intents/{name} (spike/evidence/*.schema.json).
// Never guess params: a 200 with a null schema is not a working typed intent.
// Price: $0.01 per request (x402, Sepolia test USDC), verified by unpaid 402 probes.

export const NODE_URL = "https://devnode.telegraphprotocol.com";
export const ASK_URL = `${NODE_URL}/engine/v1/ask`;
export const PRICE_USD = 0.01;

export const INTENTS = {
  // Typed audit signal (32 miners). response: verdict Secure/Needs changes/Insecure
  // (processed), vulnerability_count (scored, 0–100000), issues, summary.
  SECURITY_REVIEW_GENERAL: {
    role: "audit-signal",
    params: (input) => ({ target: `ERC-20 token contract ${input.contract} (${input.name}) on Ethereum mainnet` }),
  },
  // Query-only second opinion (18 miners, NO published schema: request/response null).
  // Called with `query` only; result is QUOTED in the memo, never parsed as typed.
  SMART_CONTRACT_AUDIT_GENERAL: {
    role: "audit-second-opinion",
    query: (input) => `Audit the ${input.name} ERC-20 token contract ${input.contract} on Ethereum mainnet for critical vulnerabilities, backdoors, and unsafe owner privileges. Summarise findings briefly.`,
  },
  // Deterministic (44 miners). response: balance_gwei (scored), address, block, chain, tx_count.
  ONCHAIN_METRIC_VERIFY_GENERAL: {
    role: "onchain",
    params: (input) => ({
      address: input.contract,
      block: input.block,
      chain: input.chain,
      metric: input.metric,
    }),
  },
  // Judgment (28 miners). response: matched (scored bool), matches, lists, match_score.
  SANCTIONS_SCREENING_MATCH_GENERAL: {
    role: "sanctions",
    params: (input) => ({ name: input.name }),
  },
  // Judgment (16 miners). response: verdict bot/likely_bot/inconclusive/likely_human/human, bot_score, signals.
  SOCIAL_BOT_DETECTION_GENERAL: {
    role: "social",
    params: (input) => ({ account: input.account }),
  },
  // Judgment (18 miners). response: verdict Approve/Request changes/Comment, findings, summary.
  CODE_REVIEW_GENERAL: {
    role: "code",
    params: (input) => ({ code: input.code }),
  },
};

// The order the desk runs them in (all six in parallel; $0.06 per memo).
export const PIPELINE = [
  "SECURITY_REVIEW_GENERAL",
  "SMART_CONTRACT_AUDIT_GENERAL",
  "ONCHAIN_METRIC_VERIFY_GENERAL",
  "SANCTIONS_SCREENING_MATCH_GENERAL",
  "SOCIAL_BOT_DETECTION_GENERAL",
  "CODE_REVIEW_GENERAL",
];

export function buildRequest(intentName, input) {
  const def = INTENTS[intentName];
  if (!def) throw new Error(`unknown intent: ${intentName}`);
  if (def.query) return { intent: intentName, query: def.query(input) };
  return { intent: intentName, params: def.params(input) };
}
