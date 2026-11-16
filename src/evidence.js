// Evidence ledger: evidence/<run-id>/{request,response,receipt,signal}.json
// per intent + memo.md/memo.html/memo.json + runs.jsonl (one line per run).
// Never write a private key here (or anywhere in the repo): the ledger holds
// only requests, responses, receipts and signal hashes.

import fs from "node:fs";
import path from "node:path";

export function newRunId() {
  const d = new Date();
  const stamp = d.toISOString().replace(/[:.]/g, "-").replace("T", "_").slice(0, 19);
  return `${stamp}_${cryptoRandom()}`;
}

function cryptoRandom() {
  return Math.random().toString(36).slice(2, 8);
}

function writeJson(file, data) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
}

export function saveRun({ outDir, runId, input, requests, results, memo, scoring, mode, totalCostUsd, totalLatencyMs, startedAt }) {
  const runDir = path.join(outDir, runId);
  fs.mkdirSync(runDir, { recursive: true });

  for (let i = 0; i < results.length; i++) {
    const r = results[i];
    const intentDir = path.join(runDir, r.intent);
    fs.mkdirSync(intentDir, { recursive: true });
    writeJson(path.join(intentDir, "request.json"), requests[i]);
    writeJson(path.join(intentDir, "response.json"), r.body ?? { error: r.error });
    if (r.receipt) writeJson(path.join(intentDir, "receipt.json"), r.receipt);
    writeJson(path.join(intentDir, "signal.json"), {
      signal_hash: r.signalHash,
      miner: r.miner,
      http_status: r.httpStatus,
      duration_ms: r.durationMs,
      cost_usd: r.costUsd,
      error: r.error,
    });
  }

  fs.writeFileSync(path.join(runDir, "memo.md"), memo.markdown);
  fs.writeFileSync(path.join(runDir, "memo.html"), memo.html);
  writeJson(path.join(runDir, "memo.json"), {
    run_id: runId,
    verdict: scoring.verdict,
    memo_sha256: memo.memoHash,
    mode,
    started_at: startedAt,
    total_cost_usd: totalCostUsd,
    total_latency_ms: totalLatencyMs,
    contract: input.contract,
    block: input.block,
    chain: input.chain,
    name: input.name,
    account: input.account,
    findings: scoring.findings,
  });

  const summary = {
    run_id: runId,
    started_at: startedAt,
    mode,
    verdict: scoring.verdict,
    contract: input.contract,
    name: input.name,
    total_cost_usd: totalCostUsd,
    total_latency_ms: totalLatencyMs,
    memo_sha256: memo.memoHash,
    signal_hashes: Object.fromEntries(results.map((r) => [r.intent, r.signalHash])),
  };
  fs.mkdirSync(outDir, { recursive: true });
  fs.appendFileSync(path.join(outDir, "runs.jsonl"), JSON.stringify(summary) + "\n");
  return { runDir, summary };
}
