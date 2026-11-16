import test from "node:test";
import assert from "node:assert/strict";
import { validateAddress, validateBlock, validateEnum, validateReviewInput, ValidationError } from "../src/validate.js";

test("valid address passes", () => {
  assert.equal(validateAddress("0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48"), "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48");
});

test("typo address is rejected before any payment", () => {
  assert.throws(() => validateAddress("not-an-address"), ValidationError);
  assert.throws(() => validateAddress("0x1234"), ValidationError);
  assert.throws(() => validateAddress("A0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48"), ValidationError);
});

test("block range 0..1e12", () => {
  assert.equal(validateBlock(0), 0);
  assert.equal(validateBlock(26427000), 26427000);
  assert.equal(validateBlock("26427000"), 26427000);
  assert.throws(() => validateBlock(-5), ValidationError);
  assert.throws(() => validateBlock(1e12 + 1), ValidationError);
  assert.throws(() => validateBlock(1.5), ValidationError);
});

test("chain / metric enums", () => {
  assert.equal(validateEnum("ethereum", ["ethereum", "polygon", "arbitrum"], "chain"), "ethereum");
  assert.throws(() => validateEnum("solana", ["ethereum", "polygon", "arbitrum"], "chain"), ValidationError);
});

test("full input validation applies defaults", () => {
  const v = validateReviewInput({
    contract: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
    block: 26427000, name: "USD Coin", account: "VitalikButerin", code: "function f(){}",
  });
  assert.equal(v.chain, "ethereum");
  assert.equal(v.metric, "balance");
});

test("full input validation rejects a bad contract", () => {
  assert.throws(() => validateReviewInput({
    contract: "typo", block: 1, name: "X", account: "x", code: "code",
  }), ValidationError);
});
