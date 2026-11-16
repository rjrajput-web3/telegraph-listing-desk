// Fixtures — deterministic inputs for reproducible runs (mock + live).
// LEGIT is real: USDC on Ethereum mainnet (spike fixture). RISKY and CONFLICT
// are INVENTED and clearly labelled as fixtures; they exist to exercise the
// REJECT and REVIEW paths, not to accuse any real token or person.

export const LEGIT = {
  label: "legit",
  contract: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
  block: 26427000,
  name: "USD Coin",
  account: "VitalikButerin",
  code: `// SPDX-License-Identifier: MIT
// USDC-style ERC-20 transfer (simplified, fixture excerpt)
function transfer(address to, uint256 amount) external returns (bool) {
    require(to != address(0), "zero address");
    require(balances[msg.sender] >= amount, "insufficient balance");
    balances[msg.sender] -= amount;
    balances[to] += amount;
    emit Transfer(msg.sender, to, amount);
    return true;
}`,
};

export const RISKY = {
  label: "risky",
  // Invented contract address — no real token. Deliberately risky fixture.
  contract: "0xDeaDbeefdEAdbeefdEadbEEFdeadbeEFdEaDbeeF",
  block: 26427000,
  name: "RiskyToken Holdings Ltd",
  account: "freemoneybot123456",
  code: `// SPDX-License-Identifier: MIT
// Deliberately risky fixture code — do NOT deploy
function rug(address to) external onlyOwner {
    selfdestruct(payable(to));
}
function drain() external onlyOwner {
    (bool ok, ) = msg.sender.delegatecall(abi.encodeWithSignature("steal()"));
    require(ok);
}`,
};

export const CONFLICT = {
  label: "conflict",
  // Scripted conflicting-evidence case: clean audit + clear sanctions, but the
  // social signal is inconclusive and the code review only comments.
  // Scoring must land on REVIEW, never auto-LIST.
  contract: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
  block: 26427000,
  name: "USD Coin",
  account: "newaccount_noprofile",
  code: `// SPDX-License-Identifier: MIT
function transfer(address to, uint256 amount) external returns (bool) {
    balances[msg.sender] -= amount;
    balances[to] += amount;
    return true;
}`,
};

export const FIXTURES = { legit: LEGIT, risky: RISKY, conflict: CONFLICT };
