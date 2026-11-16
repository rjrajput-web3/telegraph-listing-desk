// Client-side validation — runs BEFORE any payment is attempted.
// The Telegraph node does NOT validate address format (spike FINDINGS §2.5):
// a typo would otherwise silently buy a meaningless answer. Every rule
// here mirrors the live schemas fetched 2026-11-16 (spike/evidence/*.schema.json).

export const ADDRESS_RE = /^0x[0-9a-fA-F]{40}$/;
export const CHAINS = ["ethereum", "polygon", "arbitrum"];
export const METRICS = ["balance", "tx_count"];
export const MAX_BLOCK = 1e12;
export const MAX_TEXT_BYTES = 256; // on-chain request slots cap strings at 256 bytes
export const MAX_CODE_CHARS = 20000; // HTTP typed path accepted longer probes; cap for sanity

export class ValidationError extends Error {
  constructor(param, message) {
    super(`${param}: ${message}`);
    this.name = "ValidationError";
    this.param = param;
  }
}

export function validateAddress(value, param = "address") {
  if (typeof value !== "string" || !ADDRESS_RE.test(value)) {
    throw new ValidationError(param, `"${value}" is not a valid address (expected 0x + 40 hex characters)`);
  }
  return value;
}

export function validateBlock(value, param = "block") {
  const n = typeof value === "string" ? Number(value) : value;
  if (!Number.isInteger(n) || n < 0 || n > MAX_BLOCK) {
    throw new ValidationError(param, `${value} is outside 0 to 1e+12`);
  }
  return n;
}

export function validateEnum(value, allowed, param) {
  if (!allowed.includes(value)) {
    throw new ValidationError(param, `"${value}" is not one of ${allowed.join(", ")}`);
  }
  return value;
}

export function validateText(value, param, { required = true, maxBytes = MAX_TEXT_BYTES } = {}) {
  if (typeof value !== "string" || (required && value.trim().length === 0)) {
    throw new ValidationError(param, "must be a non-empty string");
  }
  if (Buffer.byteLength(value, "utf8") > maxBytes) {
    throw new ValidationError(param, `exceeds ${maxBytes} bytes`);
  }
  return value;
}

export function validateCode(value, param = "code") {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new ValidationError(param, "must be a non-empty string");
  }
  if (value.length > MAX_CODE_CHARS) {
    throw new ValidationError(param, `exceeds ${MAX_CODE_CHARS} characters`);
  }
  return value;
}

/** Validate a full review input object. Throws ValidationError on the first bad param. */
export function validateReviewInput(input) {
  return {
    contract: validateAddress(input.contract, "contract"),
    block: validateBlock(input.block, "block"),
    name: validateText(input.name, "name"),
    account: validateText(input.account, "account"),
    code: validateCode(input.code, "code"),
    chain: validateEnum(input.chain ?? "ethereum", CHAINS, "chain"),
    metric: validateEnum(input.metric ?? "balance", METRICS, "metric"),
  };
}
