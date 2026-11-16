// Signed memo generator — Markdown + HTML. Every finding cites its traceable
// evidence (miner, receipt, signal hash). Miner prose is labelled as a CLAIM,
// not a verified fact; only the `scored` field per intent is on-chain verifiable.

import crypto from "node:crypto";

function esc(s) {
  return String(s ?? "").replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function findingsTableMd(findings) {
  const rows = findings.map((f) =>
    `| ${f.rule} | ${f.level} | ${f.intent} | ${f.message.replace(/\|/g, "\\|")} | ${f.evidence ? `\`${f.evidence}\`` : "—"} |`);
  return [
    "| Rule | Level | Intent | Finding | Evidence (signal hash) |",
    "|------|-------|--------|---------|------------------------|",
    ...rows,
  ].join("\n");
}

function findingsTableHtml(findings) {
  const rows = findings.map((f) =>
    `<tr><td>${esc(f.rule)}</td><td>${esc(f.level)}</td><td>${esc(f.intent)}</td><td>${esc(f.message)}</td><td><code>${esc(f.evidence || "—")}</code></td></tr>`);
  return `<table><thead><tr><th>Rule</th><th>Level</th><th>Intent</th><th>Finding</th><th>Evidence (signal hash)</th></tr></thead><tbody>${rows.join("")}</tbody></table>`;
}

function perIntentMd(results) {
  return results.map((r) => {
    const lines = [
      `### ${r.intent}`,
      ``,
      `- Miner: ${r.miner || "unknown"}`,
      `- HTTP: ${r.httpStatus} · Latency: ${r.durationMs} ms · Cost: ${r.costUsd != null ? `$${r.costUsd.toFixed(2)}` : "n/a"}`,
      `- Signal hash: ${r.signalHash ? `\`${r.signalHash}\`` : "none"}`,
      `- Receipt: ${r.receipt ? "present (see evidence bundle)" : "none"}`,
    ];
    if (r.error) lines.push(`- Error: ${r.error}`);
    return lines.join("\n");
  }).join("\n\n");
}

function perIntentHtml(results) {
  return results.map((r) => `<h3>${esc(r.intent)}</h3><ul>
<li>Miner: ${esc(r.miner || "unknown")}</li>
<li>HTTP: ${r.httpStatus} · Latency: ${r.durationMs} ms · Cost: ${r.costUsd != null ? `$${r.costUsd.toFixed(2)}` : "n/a"}</li>
<li>Signal hash: <code>${esc(r.signalHash || "none")}</code></li>
<li>Receipt: ${r.receipt ? "present (see evidence bundle)" : "none"}</li>
${r.error ? `<li>Error: ${esc(r.error)}</li>` : ""}
</ul>`).join("\n");
}

export function buildMemo({ runId, input, results, scoring, mode, totalCostUsd, totalLatencyMs, startedAt }) {
  const { verdict, findings } = scoring;
  const anyLiveSuccess = results.some((r) => !r.error && r.httpStatus === 200);
  const liveNoteMd = anyLiveSuccess
    ? "- **LIVE RUN.** Results came from live Telegraph miners via x402 payment. Receipts and signal hashes are in the evidence bundle; verify any signal with `node bin/desk.js verify <signal-hash>`."
    : "- **LIVE RUN — NO PAID RESULTS.** Every Telegraph call was rejected before payment (e.g. zero balance, HTTP 402). $0 was charged and no miner result exists in this memo; fund the throwaway wallet and re-run.";
  const liveNoteHtml = anyLiveSuccess
    ? "<strong>LIVE RUN.</strong> Results came from live Telegraph miners via x402 payment. Receipts and signal hashes are in the evidence bundle; verify any signal with <code>node bin/desk.js verify &lt;signal-hash&gt;</code>."
    : "<strong>LIVE RUN — NO PAID RESULTS.</strong> Every Telegraph call was rejected before payment (e.g. zero balance, HTTP 402). $0 was charged and no miner result exists in this memo; fund the throwaway wallet and re-run.";
  const lines = [
    `# Listing Risk Memo — ${verdict}`,
    ``,
    `**Token:** ${input.name} · **Contract:** \`${input.contract}\` · **Block:** ${input.block} · **Chain:** ${input.chain}`,
    `**Contributor account:** ${input.account}`,
    `**Run:** \`${runId}\` · **Mode:** ${mode} · **Started:** ${startedAt}`,
    `**Verdict:** **${verdict}**`,
    ``,
    `## Findings`,
    ``,
    findingsTableMd(findings),
    ``,
    `## Per-intent evidence`,
    ``,
    perIntentMd(results),
    ``,
    `## Cost and latency`,
    ``,
    `- Paid Telegraph calls: ${results.length} × $0.01 = **$${totalCostUsd.toFixed(2)}** total`,
    `- Total latency: ${totalLatencyMs} ms (wall clock for the parallel batch)`,
    `- Network: Ethereum Sepolia test USDC (testnet) — no real money`,
    ``,
    `## Limitations (read before acting on this memo)`,
    ``,
    `- **TESTNET.** All Telegraph calls in this run were paid in Sepolia test USDC ($0.01 each). Results are test-network demonstrations, not production guarantees.`,
    `- **Miner prose is a claim, not a verified fact.** Only one field per intent is \`scored\` (on-chain verifiable): \`vulnerability_count\`, \`matched\`, \`balance_gwei\`. Verdicts, issues, summaries and signals lists are miner prose; this memo cites them as claims from the named miner.`,
    `- **Audit second opinion is untyped.** \`SMART_CONTRACT_AUDIT_GENERAL\` has no published schema; its result is quoted verbatim and was never parsed or scored.`,
    `- **On-chain scope is narrow.** The on-chain intent verifies a balance at one block; it does not measure holder concentration, total supply, or liquidity. A LIST verdict means "no red flag found by these six checks", not "this token is safe".`,
    `- **Conflicting or uncertain evidence always resolves to REVIEW, never auto-LIST.** A human listings reviewer must make the final call.`,
    mode === "mock"
      ? `- **MOCK RUN.** Results were replayed from recorded 402-challenge shapes with synthetic shaped data. No payment was made and no live miner was consulted.`
      : liveNoteMd,
    ``,
    `## Traceability`,
    ``,
    `- Evidence bundle: \`evidence/${runId}/\` (request, response, receipt and signal files per intent) plus \`evidence/runs.jsonl\`.`,
    `- Memo hash (SHA-256 of this Markdown, excluding this line): see \`memo.json\` in the evidence bundle.`,
    ``,
  ];
  const markdown = lines.join("\n");
  const memoHash = crypto.createHash("sha256").update(markdown).digest("hex");

  const html = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8"><title>Listing Risk Memo — ${esc(verdict)}</title>
<style>body{font-family:system-ui,sans-serif;max-width:900px;margin:2rem auto;padding:0 1rem;line-height:1.5}table{border-collapse:collapse;width:100%}th,td{border:1px solid #ccc;padding:.4rem;text-align:left;vertical-align:top}code{word-break:break-all}</style>
</head><body>
<h1>Listing Risk Memo — ${esc(verdict)}</h1>
<p><strong>Token:</strong> ${esc(input.name)} · <strong>Contract:</strong> <code>${esc(input.contract)}</code> · <strong>Block:</strong> ${input.block} · <strong>Chain:</strong> ${esc(input.chain)}</p>
<p><strong>Contributor account:</strong> ${esc(input.account)}</p>
<p><strong>Run:</strong> <code>${esc(runId)}</code> · <strong>Mode:</strong> ${esc(mode)} · <strong>Started:</strong> ${esc(startedAt)}</p>
<p><strong>Verdict:</strong> <strong>${esc(verdict)}</strong></p>
<h2>Findings</h2>
${findingsTableHtml(findings)}
<h2>Per-intent evidence</h2>
${perIntentHtml(results)}
<h2>Cost and latency</h2>
<ul><li>Paid Telegraph calls: ${results.length} × $0.01 = <strong>$${totalCostUsd.toFixed(2)}</strong> total</li><li>Total latency: ${totalLatencyMs} ms (wall clock for the parallel batch)</li><li>Network: Ethereum Sepolia test USDC (testnet) — no real money</li></ul>
<h2>Limitations (read before acting on this memo)</h2>
<ul>
<li><strong>TESTNET.</strong> All Telegraph calls in this run were paid in Sepolia test USDC ($0.01 each). Results are test-network demonstrations, not production guarantees.</li>
<li><strong>Miner prose is a claim, not a verified fact.</strong> Only one field per intent is <code>scored</code> (on-chain verifiable): <code>vulnerability_count</code>, <code>matched</code>, <code>balance_gwei</code>. Verdicts, issues, summaries and signals lists are miner prose; this memo cites them as claims from the named miner.</li>
<li><strong>Audit second opinion is untyped.</strong> <code>SMART_CONTRACT_AUDIT_GENERAL</code> has no published schema; its result is quoted verbatim and was never parsed or scored.</li>
<li><strong>On-chain scope is narrow.</strong> The on-chain intent verifies a balance at one block; it does not measure holder concentration, total supply, or liquidity. A LIST verdict means "no red flag found by these six checks", not "this token is safe".</li>
<li><strong>Conflicting or uncertain evidence always resolves to REVIEW, never auto-LIST.</strong> A human listings reviewer must make the final call.</li>
<li>${mode === "mock" ? "<strong>MOCK RUN.</strong> Results were replayed from recorded 402-challenge shapes with synthetic shaped data. No payment was made and no live miner was consulted." : liveNoteHtml}</li>
</ul>
<h2>Traceability</h2>
<p>Evidence bundle: <code>evidence/${esc(runId)}/</code> plus <code>evidence/runs.jsonl</code>. Memo SHA-256: <code>${memoHash}</code></p>
</body></html>`;

  return { markdown, html, memoHash };
}
