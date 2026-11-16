import test from "node:test";
import assert from "node:assert/strict";
import { score } from "../src/scoring.js";

function result(intent, body, extra = {}) {
  return { intent, httpStatus: 200, durationMs: 10, body, receipt: null, signalHash: "0x" + "ab".repeat(32), costUsd: 0.01, miner: "m", error: null, ...extra };
}

function clean() {
  return [
    result("SECURITY_REVIEW_GENERAL", { verdict: "Secure", vulnerability_count: 0, issues: [], summary: "" }),
    result("SMART_CONTRACT_AUDIT_GENERAL", { result: "looks fine" }),
    result("ONCHAIN_METRIC_VERIFY_GENERAL", { balance_gwei: 100, address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48", block: "26427000", chain: "ethereum" }),
    result("SANCTIONS_SCREENING_MATCH_GENERAL", { name: "USD Coin", matched: false, match_score: 0.02 }),
    result("SOCIAL_BOT_DETECTION_GENERAL", { account: "x", verdict: "human", bot_score: 0.08 }),
    result("CODE_REVIEW_GENERAL", { verdict: "Approve", findings: [] }),
  ];
}

test("clean evidence -> LIST", () => {
  const { verdict } = score(clean());
  assert.equal(verdict, "LIST");
});

test("Insecure security verdict -> REJECT", () => {
  const rs = clean();
  rs[0] = result("SECURITY_REVIEW_GENERAL", { verdict: "Insecure", vulnerability_count: 3, issues: ["x"], summary: "" });
  assert.equal(score(rs).verdict, "REJECT");
});

test("vulnerability_count > 0 -> REVIEW", () => {
  const rs = clean();
  rs[0] = result("SECURITY_REVIEW_GENERAL", { verdict: "Needs changes", vulnerability_count: 1, issues: ["x"], summary: "" });
  assert.equal(score(rs).verdict, "REVIEW");
});

test("sanctions matched=true -> REJECT (beats clean audit)", () => {
  const rs = clean();
  rs[3] = result("SANCTIONS_SCREENING_MATCH_GENERAL", { name: "X", matched: true, match_score: 0.9 });
  assert.equal(score(rs).verdict, "REJECT");
});

test("likely_bot -> REVIEW", () => {
  const rs = clean();
  rs[4] = result("SOCIAL_BOT_DETECTION_GENERAL", { account: "x", verdict: "likely_bot", bot_score: 0.8 });
  assert.equal(score(rs).verdict, "REVIEW");
});

test("inconclusive social -> REVIEW (uncertain evidence never auto-LISTs)", () => {
  const rs = clean();
  rs[4] = result("SOCIAL_BOT_DETECTION_GENERAL", { account: "x", verdict: "inconclusive", bot_score: 0.5 });
  assert.equal(score(rs).verdict, "REVIEW");
});

test("code Request changes -> REVIEW", () => {
  const rs = clean();
  rs[5] = result("CODE_REVIEW_GENERAL", { verdict: "Request changes", findings: ["x"] });
  assert.equal(score(rs).verdict, "REVIEW");
});

test("failed intent -> REVIEW (incomplete evidence)", () => {
  const rs = clean();
  rs[2] = result("ONCHAIN_METRIC_VERIFY_GENERAL", null, { httpStatus: 402, error: "HTTP 402: payment required" });
  assert.equal(score(rs).verdict, "REVIEW");
});

test("audit second opinion is never scored: hostile prose alone cannot REJECT", () => {
  const rs = clean();
  rs[1] = result("SMART_CONTRACT_AUDIT_GENERAL", { result: "critical vulnerability, insecure, backdoor" });
  assert.equal(score(rs).verdict, "LIST");
});
