// Review pipeline: validate (before any payment) -> 6 paid Telegraph calls
// in parallel -> score -> memo -> evidence ledger.
// Live mode: real x402 calls, $0.06 per memo, spend cap $0.10/payment.
// Mock mode: replayed recorded shapes, $0, no funding, no network.

import fs from "node:fs";
import path from "node:path";
import { validateReviewInput } from "./validate.js";
import { PIPELINE, buildRequest, PRICE_USD } from "./intents.js";
import { score } from "./scoring.js";
import { buildMemo } from "./memo.js";
import { saveRun, newRunId } from "./evidence.js";
import { mockResult } from "./mock.js";
import { makePaidFetch, accountFromKey, askPaid } from "./telegraph.js";

export function loadPrivateKey() {
  const file = process.env.TELEGRAPH_KEY_FILE || ".secrets/throwaway-sepolia.key";
  if (fs.existsSync(file)) return fs.readFileSync(file, "utf8").trim();
  if (process.env.EVM_PRIVATE_KEY) return process.env.EVM_PRIVATE_KEY.trim();
  throw new Error(
    "No throwaway Sepolia key found. Set TELEGRAPH_KEY_FILE (default .secrets/throwaway-sepolia.key) " +
    "or EVM_PRIVATE_KEY. Live mode needs a funded throwaway wallet; see README (Funding).",
  );
}

export async function runReview(rawInput, { mock = false, outDir = "evidence" } = {}) {
  // 1. Client-side validation BEFORE any payment.
  const input = validateReviewInput(rawInput);
  const startedAt = new Date().toISOString();
  const runId = newRunId();
  const requests = PIPELINE.map((intent) => buildRequest(intent, input));

  // 2. Six paid calls in parallel.
  const t0 = Date.now();
  let results;
  if (mock) {
    results = requests.map((req) => mockResult(req.intent, input));
  } else {
    const account = accountFromKey(loadPrivateKey());
    const fetchWithPayment = makePaidFetch(account);
    results = await Promise.all(requests.map((req) => askPaid(fetchWithPayment, req)));
  }
  const totalLatencyMs = Date.now() - t0;

  // 3. Score, 4. memo, 5. ledger.
  const scoringResult = score(results);
  const totalCostUsd = Math.round(results.reduce((sum, r) => sum + (r.costUsd ?? 0), 0) * 100) / 100;
  const memo = buildMemo({
    runId, input, results, scoring: scoringResult,
    mode: mock ? "mock" : "live",
    totalCostUsd, totalLatencyMs, startedAt,
  });
  const { runDir, summary } = saveRun({
    outDir, runId, input, requests, results, memo,
    scoring: scoringResult, mode: mock ? "mock" : "live",
    totalCostUsd, totalLatencyMs, startedAt,
  });

  return {
    runId, runDir, input, results, scoring: scoringResult,
    memo, mode: mock ? "mock" : "live",
    totalCostUsd, totalLatencyMs, startedAt, summary,
  };
}

export { PRICE_USD };
export function defaultOutDir() {
  return path.join(process.cwd(), "evidence");
}
