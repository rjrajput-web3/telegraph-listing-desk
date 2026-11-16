// Telegraph spike client — docs x402 pattern (docs.telegraphprotocol.com/docs/using/x402-inference).
// Usage: EVM_PRIVATE_KEY=$(cat ../.secrets/throwaway-sepolia.key) node ask.mjs <intent> '<params-json>' <out-dir>
// Saves request.json, response.json (or error), receipt.json (decoded x-telegraph-receipt),
// payment-response header, status + duration. Spend cap $0.10/payment. Testnet only.
import { wrapFetchWithPaymentFromConfig } from "@x402/fetch";
import { ExactEvmScheme } from "@x402/evm";
import { privateKeyToAccount } from "viem/accounts";
import fs from "node:fs";

const [intent, paramsJson, outDir] = process.argv.slice(2);
if (!intent || !paramsJson || !outDir) {
  console.error("usage: node ask.mjs <intent> '<params-json>' <out-dir>");
  process.exit(2);
}
const params = JSON.parse(paramsJson);
const account = privateKeyToAccount(process.env.EVM_PRIVATE_KEY);
const fetchWithPayment = wrapFetchWithPaymentFromConfig(fetch, {
  schemes: [{ network: "eip155:11155111", client: new ExactEvmScheme(account) }],
  spendControls: {
    allowedAssets: [{
      network: "eip155:11155111",
      asset: "0xcc194e1a843B658526D0D5C431f670028582Ae17",
      maxAmountPerPayment: "100000",
    }],
  },
});

fs.mkdirSync(outDir, { recursive: true });
const request = { intent, params };
fs.writeFileSync(`${outDir}/request.json`, JSON.stringify(request, null, 2));
const t0 = Date.now();
let res;
try {
  res = await fetchWithPayment("https://devnode.telegraphprotocol.com/engine/v1/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(request),
  });
} catch (e) {
  fs.writeFileSync(`${outDir}/client-error.txt`, String(e?.stack || e));
  console.log("CLIENT_ERROR", String(e?.message || e));
  process.exit(1);
}
const duration_ms = Date.now() - t0;
const text = await res.text();
let body;
try { body = JSON.parse(text); } catch { body = { raw: text }; }
fs.writeFileSync(`${outDir}/response.json`, JSON.stringify(body, null, 2));
const receipt = res.headers.get("x-telegraph-receipt");
if (receipt) {
  try {
    fs.writeFileSync(`${outDir}/receipt.json`, JSON.stringify(JSON.parse(Buffer.from(receipt, "base64").toString()), null, 2));
  } catch { fs.writeFileSync(`${outDir}/receipt.raw.txt`, receipt); }
}
const payResp = res.headers.get("payment-response");
if (payResp) fs.writeFileSync(`${outDir}/payment-response.txt`, payResp);
fs.writeFileSync(`${outDir}/meta.json`, JSON.stringify({
  intent, http_status: res.status, duration_ms,
  signal_hash: body.signal_hash || null,
  cost_usd: body.cost_usd ?? null,
  miner_id: body.miner_id ?? null,
  miner_name: body.miner_name ?? null,
  result_shape: body.result_shape ?? null,
  field_status: body.field_status ?? null,
  has_receipt_header: !!receipt,
  has_payment_response_header: !!payResp,
  wallet: account.address,
}, null, 2));
console.log(JSON.stringify({ http_status: res.status, duration_ms, signal_hash: body.signal_hash || null, cost_usd: body.cost_usd ?? null, miner: body.miner_name || body.miner_id || null }));
