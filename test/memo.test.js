import test from "node:test";
import assert from "node:assert/strict";
import { buildMemo } from "../src/memo.js";
import { score } from "../src/scoring.js";
import { mockResult } from "../src/mock.js";
import { LEGIT } from "../src/fixtures.js";

function runFixture(fixture) {
  const input = { ...fixture, chain: "ethereum", metric: "balance" };
  const intents = ["SECURITY_REVIEW_GENERAL", "SMART_CONTRACT_AUDIT_GENERAL", "ONCHAIN_METRIC_VERIFY_GENERAL", "SANCTIONS_SCREENING_MATCH_GENERAL", "SOCIAL_BOT_DETECTION_GENERAL", "CODE_REVIEW_GENERAL"];
  const results = intents.map((i) => mockResult(i, input));
  const scoring = score(results);
  return { input, results, scoring };
}

test("memo for legit fixture says LIST and cites signal hashes", () => {
  const { input, results, scoring } = runFixture(LEGIT);
  assert.equal(scoring.verdict, "LIST");
  const memo = buildMemo({ runId: "test-run", input, results, scoring, mode: "mock", totalCostUsd: 0.06, totalLatencyMs: 100, startedAt: "2026-11-16T00:00:00Z" });
  assert.match(memo.markdown, /# Listing Risk Memo — LIST/);
  assert.match(memo.markdown, /TESTNET/);
  assert.match(memo.markdown, /MOCK RUN/);
  assert.match(memo.markdown, /\$0\.06/);
  assert.match(memo.markdown, /0x[0-9a-f]{64}/);
  assert.match(memo.html, /Listing Risk Memo — LIST/);
  assert.equal(memo.memoHash.length, 64);
});

test("memo limitations section is present in both formats", () => {
  const { input, results, scoring } = runFixture(LEGIT);
  const memo = buildMemo({ runId: "t", input, results, scoring, mode: "mock", totalCostUsd: 0.06, totalLatencyMs: 1, startedAt: "x" });
  for (const doc of [memo.markdown, memo.html]) {
    assert.match(doc, /Limitations/);
    assert.match(doc, /claim, not a verified fact/);
    assert.match(doc, /never auto-LIST/);
  }
});
