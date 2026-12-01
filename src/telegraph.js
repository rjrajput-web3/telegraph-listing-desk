// x402 client for the Telegraph dev node — the spike's proven pattern
// (spike/client/ask.mjs): 402 -> sign (EIP-712 exact, Sepolia test USDC) -> retry.
// Spend cap $0.10/payment (10x the $0.01 price). Testnet only.
// Also: signal verification via GET /engine/v1/signal/{hash} + keccak re-derivation
// (docs command, FINDINGS §3).

import { wrapFetchWithPaymentFromConfig } from "@x402/fetch";
import { ExactEvmScheme } from "@x402/evm";
import { privateKeyToAccount } from "viem/accounts";
import { keccak256, toBytes } from "viem";
import { ASK_URL, NODE_URL } from "./intents.js";

export const SEPOLIA_USDC = "0xcc194e1a843B658526D0D5C431f670028582Ae17";
export const MAX_AMOUNT_PER_PAYMENT = "100000"; // $0.10 in 6-decimal USDC

export function makePaidFetch(account) {
  // Escrow rail (node dropped Sepolia `exact`; escrow is the Sepolia option):
  // on 402, sign the node's EIP-191 template and retry with X-PAYMENT.
  // Spend cap enforced before signing. Testnet only.
  return async (url, init) => {
    const first = await fetch(url, init);
    if (first.status !== 402) return first;
    const challenge = await first.clone().json().catch(() => null);
    const escrow = challenge?.accepts?.find((a) => a.scheme === "escrow");
    if (!escrow) return first;
    const template = escrow.extra.message;
    const now = Math.floor(Date.now() / 1000);
    const authorization = {
      from: account.address.toLowerCase(),
      to: escrow.payTo,
      value: template.match(/Amount:\s*(\d+)\s*uUSDC/)[1],
      validAfter: String(now - 5),
      validBefore: String(now + 100),
      nonce: crypto.randomUUID(),
    };
    if (BigInt(authorization.value) > BigInt(MAX_AMOUNT_PER_PAYMENT)) {
      throw new Error(`spend cap exceeded: ${authorization.value} > ${MAX_AMOUNT_PER_PAYMENT}`);
    }
    const message = template
      .replace("{from}", authorization.from)
      .replace("{nonce}", authorization.nonce)
      .replace("{validAfter}", authorization.validAfter)
      .replace("{validBefore}", authorization.validBefore);
    const signature = await account.signMessage({ message });
    const payment = Buffer.from(JSON.stringify({
      x402Version: 2,
      scheme: "escrow",
      network: "eip155:11155111",
      payload: { signature, authorization },
    })).toString("base64");
    return fetch(url, { ...init, headers: { ...init.headers, "X-PAYMENT": payment } });
  };
}

export function accountFromKey(privateKey) {
  return privateKeyToAccount(privateKey);
}

/**
 * One paid Telegraph call. Returns:
 * { intent, httpStatus, durationMs, body, receipt, signalHash, costUsd, miner, error }
 * A 402 after the signed retry means the facilitator rejected payment
 * (e.g. zero balance) — $0 charged, reported as an error, never as a result.
 */
export async function askPaid(fetchWithPayment, request) {
  const t0 = Date.now();
  let res;
  try {
    res = await fetchWithPayment(ASK_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(request),
    });
  } catch (e) {
    return { intent: request.intent, httpStatus: 0, durationMs: Date.now() - t0, body: null, receipt: null, signalHash: null, costUsd: null, miner: null, error: String(e?.message || e) };
  }
  const durationMs = Date.now() - t0;
  const text = await res.text();
  let body;
  try { body = JSON.parse(text); } catch { body = { raw: text }; }
  const receiptHeader = res.headers.get("x-telegraph-receipt") || res.headers.get("x-payment-response");
  let receipt = null;
  if (receiptHeader) {
    try { receipt = JSON.parse(Buffer.from(receiptHeader, "base64").toString("utf8")); }
    catch { receipt = { raw: receiptHeader }; }
  }
  const result = {
    intent: request.intent,
    httpStatus: res.status,
    durationMs,
    body,
    receipt,
    signalHash: body?.signal_hash || null,
    costUsd: typeof body?.cost_usd === "number" ? body.cost_usd : null,
    miner: body?.miner_name || body?.miner_id || null,
    error: null,
  };
  if (res.status !== 200) {
    result.error = `HTTP ${res.status}: ${body?.error || body?.message || "payment required / request rejected — $0 charged"}`;
  }
  return result;
}

/** Canonical JSON used by the docs' re-derivation: sorted keys, compact,
 *  wallet_address lowercased inside payload, < > & escaped as \u003c \u003e \u0026. */
export function canonicalSignalString(signalJson) {
  const payload = structuredClone(signalJson.payload ?? signalJson);
  if (payload && typeof payload.wallet_address === "string") {
    payload.wallet_address = payload.wallet_address.toLowerCase();
  }
  const sorted = sortKeys(payload);
  return JSON.stringify(sorted)
    .replace(/</g, "\\u003c")
    .replace(/>/g, "\\u003e")
    .replace(/&/g, "\\u0026");
}

function sortKeys(value) {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.keys(value).sort().map((k) => [k, sortKeys(value[k])]),
    );
  }
  return value;
}

/** Fetch a signal and re-derive its keccak256 hash. Returns
 *  { hash, signal, derivedHash, matches }. `fetchFn` injectable for tests/mock. */
export async function verifySignal(hash, fetchFn = fetch) {
  const res = await fetchFn(`${NODE_URL}/engine/v1/signal/${hash}`);
  if (!res.ok) throw new Error(`signal fetch failed: HTTP ${res.status}`);
  const signal = await res.json();
  const derivedHash = keccak256(toBytes(canonicalSignalString(signal)));
  return { hash, signal, derivedHash, matches: derivedHash.toLowerCase() === hash.toLowerCase() };
}
