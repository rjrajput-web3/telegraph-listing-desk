#!/usr/bin/env node
// Telegraph Listing Desk CLI.
//   node bin/desk.js review --contract <addr> --block <n> --name <token-name>
//       --account <handle> --code-file <path> [--mock] [--out <dir>]
//       [--chain ethereum|polygon|arbitrum] [--metric balance|tx_count]
//   node bin/desk.js review --fixture legit|risky|conflict [--mock] [--out <dir>]
//   node bin/desk.js verify <signal-hash> [--mock]
// Live mode (no --mock) pays 6 × $0.01 Sepolia test USDC via x402 and needs a
// funded throwaway wallet key (see README). Mock mode costs $0 and needs nothing.

import fs from "node:fs";
import { runReview } from "../src/desk.js";
import { FIXTURES } from "../src/fixtures.js";
import { verifySignal } from "../src/telegraph.js";
import { mockVerifySignal } from "../src/mock.js";
import { ValidationError } from "../src/validate.js";

function usage() {
  console.error(`usage:
  node bin/desk.js review --contract <addr> --block <n> --name <token-name> --account <handle> --code-file <path> [--mock] [--out <dir>]
  node bin/desk.js review --fixture legit|risky|conflict [--mock] [--out <dir>]
  node bin/desk.js verify <signal-hash> [--mock]`);
}

function parseFlags(args) {
  const flags = {};
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a.startsWith("--")) {
      const key = a.slice(2);
      const next = args[i + 1];
      if (next === undefined || next.startsWith("--")) { flags[key] = true; }
      else { flags[key] = next; i++; }
    } else {
      (flags._ ??= []).push(a);
    }
  }
  return flags;
}

async function cmdReview(flags) {
  let input;
  if (flags.fixture) {
    const fixture = FIXTURES[flags.fixture];
    if (!fixture) {
      console.error(`unknown fixture: ${flags.fixture} (legit|risky|conflict)`);
      process.exit(2);
    }
    input = { ...fixture };
  } else {
    if (!flags["code-file"]) { console.error("missing --code-file"); usage(); process.exit(2); }
    for (const req of ["contract", "block", "name", "account"]) {
      if (!flags[req]) { console.error(`missing --${req}`); usage(); process.exit(2); }
    }
    const code = fs.readFileSync(flags["code-file"], "utf8");
    input = {
      contract: flags.contract,
      block: flags.block,
      name: flags.name,
      account: flags.account,
      code,
      chain: flags.chain,
      metric: flags.metric,
    };
  }
  const outDir = flags.out || "evidence";
  try {
    const run = await runReview(input, { mock: !!flags.mock, outDir });
    console.log(JSON.stringify({
      verdict: run.scoring.verdict,
      mode: run.mode,
      run_id: run.runId,
      run_dir: run.runDir,
      total_cost_usd: run.totalCostUsd,
      total_latency_ms: run.totalLatencyMs,
      findings: run.scoring.findings.map((f) => `${f.rule}:${f.level} ${f.message}`),
    }, null, 2));
    console.log(`\nMemo: ${run.runDir}/memo.md`);
  } catch (e) {
    if (e instanceof ValidationError) {
      // Invalid input is refused BEFORE any payment: $0 charged.
      console.error(JSON.stringify({ error: "invalid_params", param: e.param, message: e.message }));
      process.exit(3);
    }
    console.error(`error: ${e.message}`);
    process.exit(1);
  }
}

async function cmdVerify(flags) {
  const hash = (flags._ || [])[0];
  if (!hash || !/^0x[0-9a-fA-F]{64}$/.test(hash)) {
    console.error("verify needs a 0x + 64 hex signal hash");
    process.exit(2);
  }
  try {
    const result = flags.mock ? mockVerifySignal(hash) : await verifySignal(hash);
    console.log(JSON.stringify({
      hash: result.hash,
      derived_hash: result.derivedHash,
      matches: result.matches,
      signal: result.signal,
    }, null, 2));
    process.exit(result.matches ? 0 : 1);
  } catch (e) {
    console.error(`verify failed: ${e.message}`);
    process.exit(1);
  }
}

const [cmd, ...rest] = process.argv.slice(2);
const flags = parseFlags(rest);
if (cmd === "review") await cmdReview(flags);
else if (cmd === "verify") await cmdVerify(flags);
else { usage(); process.exit(2); }
