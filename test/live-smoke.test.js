// Live smoke test — SKIPPED by default. Needs a funded throwaway Sepolia
// wallet (test USDC minted) and network access. Run with:
//   TELEGRAPH_LIVE=1 node --test test/live-smoke.test.js
// Funding is currently BLOCKED on a human captcha (see README / spike FINDINGS §5).
// Do NOT attempt faucet/captcha routes from automation.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

const LIVE = process.env.TELEGRAPH_LIVE === "1";

test("live: one paid call returns a receipt + signal hash", { skip: !LIVE }, async () => {
  const { runReview } = await import("../src/desk.js");
  const { LEGIT } = await import("../src/fixtures.js");
  const run = await runReview({ ...LEGIT, chain: "ethereum", metric: "balance" }, { mock: false, outDir: "evidence" });
  assert.equal(run.results.length, 6);
  for (const r of run.results) {
    assert.equal(r.httpStatus, 200, `${r.intent} failed: ${r.error}`);
    assert.ok(r.signalHash, `${r.intent} has no signal hash`);
    assert.ok(r.receipt, `${r.intent} has no receipt`);
    assert.equal(r.costUsd, 0.01);
  }
  assert.equal(run.totalCostUsd, 0.06);
  assert.ok(["LIST", "REVIEW", "REJECT"].includes(run.scoring.verdict));
});

test("live: signal verification re-derives the hash", { skip: !LIVE }, async () => {
  const { verifySignal } = await import("../src/telegraph.js");
  const runs = fs.readFileSync("evidence/runs.jsonl", "utf8").trim().split("\n").map((l) => JSON.parse(l));
  const last = runs[runs.length - 1];
  const hash = last.signal_hashes.ONCHAIN_METRIC_VERIFY_GENERAL;
  const v = await verifySignal(hash);
  assert.equal(v.matches, true, `derived ${v.derivedHash} != ${hash}`);
});
