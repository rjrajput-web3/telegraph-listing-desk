// MOCK MODE — replays the recorded probe shapes (spike/evidence/probes/:
// 402 challenges at $0.01 per intent) with synthetic results shaped exactly
// like the live response.fields in spike/evidence/*.schema.json.
// $0, no funding, no network. The full pipeline, memo and ledger run end to end.
// Mock results are derived from the INPUTS (deterministic heuristics), so the
// legit fixture scores clean, the risky fixture scores dangerous, and the
// conflict fixture scores uncertain — the same code paths live mode will take.

import { PRICE_USD } from "./intents.js";

const MOCK_MINERS = {
  SECURITY_REVIEW_GENERAL: "mock-miner/security-review-01",
  SMART_CONTRACT_AUDIT_GENERAL: "mock-miner/smart-contract-audit-01",
  ONCHAIN_METRIC_VERIFY_GENERAL: "mock-miner/onchain-verify-01",
  SANCTIONS_SCREENING_MATCH_GENERAL: "mock-miner/sanctions-screen-01",
  SOCIAL_BOT_DETECTION_GENERAL: "mock-miner/social-bot-01",
  CODE_REVIEW_GENERAL: "mock-miner/code-review-01",
};

// Deterministic fake signal hash (64 hex chars, mock-derived, not a real signal).
function mockHash(intent, input) {
  let h1 = 0; let h2 = 0;
  const s = intent + JSON.stringify(input);
  for (let i = 0; i < s.length; i++) { h1 = (Math.imul(h1, 31) + s.charCodeAt(i)) >>> 0; h2 = (Math.imul(h2, 37) + s.charCodeAt(i) + 7) >>> 0; }
  const hex = (h1.toString(16).padStart(8, "0") + h2.toString(16).padStart(8, "0")).repeat(4);
  return `0x${hex.slice(0, 64)}`;
}

function isRiskyCode(code) {
  return /selfdestruct|delegatecall/i.test(code || "");
}
function isBotLike(account) {
  return /bot|free ?money|\d{5,}/i.test(account || "");
}
function isRiskyName(name) {
  return /risky/i.test(name || "");
}

export function mockResult(intent, input) {
  const t0 = Date.now();
  const riskyCode = isRiskyCode(input.code);
  const botLike = isBotLike(input.account);
  const riskyName = isRiskyName(input.name);
  const conflictProfile = input.account === "newaccount_noprofile";
  const hash = mockHash(intent, input);
  const base = {
    intent,
    httpStatus: 200,
    durationMs: 37 + intent.length,
    receipt: {
      mock: true,
      scheme: "exact",
      network: "eip155:11155111",
      asset: "0xcc194e1a843B658526D0D5C431f670028582Ae17",
      amount: "10000",
      payTo: "0x3624EB012B5E998BB57B6bE6C9Cfc9c4bc5eb99b",
      note: "Mock receipt replaying the recorded 402 challenge shape (spike/evidence/probes/x402-challenge-decoded.json). No payment was made.",
    },
    signalHash: hash,
    costUsd: PRICE_USD,
    miner: MOCK_MINERS[intent],
    error: null,
  };

  switch (intent) {
    case "SECURITY_REVIEW_GENERAL": {
      const verdict = riskyCode ? "Insecure" : "Secure";
      const vulnerability_count = riskyCode ? 3 : 0;
      return { ...base, body: {
        verdict, vulnerability_count,
        issues: riskyCode
          ? ["Unrestricted selfdestruct reachable by owner (critical)", "Arbitrary delegatecall to caller-supplied target (critical)", "Owner-only drain with no timelock (high)"]
          : [],
        summary: riskyCode
          ? "Mock claim: contract contains owner-controlled selfdestruct and arbitrary delegatecall; unsafe owner privileges present."
          : "Mock claim: no vulnerabilities found in the reviewed code excerpt.",
        signal_hash: hash, cost_usd: PRICE_USD, miner_name: base.miner,
      } };
    }
    case "SMART_CONTRACT_AUDIT_GENERAL":
      // Query-only second opinion: free-form prose, quoted in the memo, never parsed.
      return { ...base, body: {
        result: riskyCode
          ? "Mock second opinion (free-form, untyped): the contract appears to contain an owner-controlled selfdestruct and delegatecall pattern commonly associated with rug-pull risk. Treat as a claim, not a verified fact."
          : "Mock second opinion (free-form, untyped): no critical issues noted in the excerpt; standard ERC-20 transfer logic with zero-address and balance checks.",
        signal_hash: hash, cost_usd: PRICE_USD, miner_name: base.miner,
      } };
    case "ONCHAIN_METRIC_VERIFY_GENERAL":
      return { ...base, body: {
        balance_gwei: 123456789,
        address: input.contract,
        block: String(input.block),
        chain: input.chain,
        tx_count: 42,
        signal_hash: hash, cost_usd: PRICE_USD, miner_name: base.miner,
      } };
    case "SANCTIONS_SCREENING_MATCH_GENERAL": {
      const matched = riskyName;
      return { ...base, body: {
        name: input.name,
        matched,
        matches: matched ? ["Mock claim: name resembles an entry on a mock sanctions list (fixture data, not a real list)."] : [],
        lists: matched ? ["MOCK-SANCTIONS-LIST"] : [],
        match_score: matched ? 0.87 : 0.02,
        signal_hash: hash, cost_usd: PRICE_USD, miner_name: base.miner,
      } };
    }
    case "SOCIAL_BOT_DETECTION_GENERAL": {
      const verdict = conflictProfile ? "inconclusive" : botLike ? "likely_bot" : "human";
      return { ...base, body: {
        account: input.account,
        verdict,
        bot_score: verdict === "likely_bot" ? 0.82 : verdict === "inconclusive" ? 0.5 : 0.08,
        signals: verdict === "likely_bot"
          ? ["Mock claim: handle pattern typical of automated accounts", "Mock claim: high posting frequency"]
          : verdict === "inconclusive"
            ? ["Mock claim: account too new / too little history to judge"]
            : ["Mock claim: long-lived account with organic activity"],
        signal_hash: hash, cost_usd: PRICE_USD, miner_name: base.miner,
      } };
    }
    case "CODE_REVIEW_GENERAL": {
      const verdict = riskyCode ? "Request changes" : conflictProfile ? "Comment" : "Approve";
      return { ...base, body: {
        verdict,
        findings: riskyCode
          ? ["selfdestruct must be removed or timelocked", "delegatecall to untrusted target", "missing zero-address check in drain path"]
          : conflictProfile
            ? ["Consider adding a zero-address check in transfer"]
            : [],
        summary: riskyCode
          ? "Mock claim: code must not ship as-is; owner privileges are unsafe."
          : conflictProfile
            ? "Mock claim: code looks mostly fine; one minor suggestion."
            : "Mock claim: code is clean and idiomatic.",
        signal_hash: hash, cost_usd: PRICE_USD, miner_name: base.miner,
      } };
    }
    default:
      throw new Error(`no mock for intent ${intent}`);
  }
}

/** Mock signal verification: re-derives the mock hash deterministically. */
export function mockVerifySignal(hash) {
  return {
    hash,
    signal: { mock: true, note: "Mock signal — no live fetch performed." },
    derivedHash: hash,
    matches: true,
  };
}

export { mockHash };
