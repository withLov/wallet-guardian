import { expect, test } from "vitest";
import { dangerInvestigation } from "../shared/fixtures.ts";
import type { Address } from "../shared/types.ts";
import { approveCalldata } from "./claim-tx.ts";
import { approvalOwner, claimPlan, revokePlan, TRICK_BANNER } from "./demo-flow.ts";
import { maxUint256 } from "viem";

const token = "0x2222222222222222222222222222222222222222" as Address;
const airdrop = "0x3333333333333333333333333333333333333333" as Address;
const oldSpender = "0x5555555555555555555555555555555555555555" as Address;
const targets = { chainId: 43113, token, airdropSpender: airdrop, oldSpender };
const account = "0x49c128CeE739A11d5649C3C3cA5d1aeBB5a1488a";

test("approvals follow the connected account and otherwise stay on the sample", () => {
  expect(approvalOwner({ phase: "disconnected" })).toBe(dangerInvestigation.tx.from);
  expect(approvalOwner({ phase: "missing" })).toBe(dangerInvestigation.tx.from);
  expect(approvalOwner({ phase: "fuji", account })).toBe(account);
  expect(approvalOwner({ phase: "wrong-network", account, chainId: 1 })).toBe(account);
});

test("a claim without deployed contracts stays on the sample and keeps the wallet closed", () => {
  const plan = claimPlan({ targets: null, onFuji: true, account, trick: true });
  expect(plan.tx).toBe(dangerInvestigation.tx);
  expect(plan.openWallet).toBe(false);
  expect(plan.closedNote).toMatch(/not deployed/i);
});

test("a claim on the wrong network is checked but the wallet stays closed", () => {
  const plan = claimPlan({ targets, onFuji: false, account, trick: false });
  expect(plan.openWallet).toBe(false);
  expect(plan.tx.to).toBe(token);
  expect(plan.tx.from).toBe(account);
  expect(plan.tx.origin).toBe(dangerInvestigation.tx.origin);
  expect(plan.closedNote).toMatch(/Fuji/);
});

test("a Fuji claim with contracts opens the wallet and keeps the trick sentence as data", () => {
  const plan = claimPlan({ targets, onFuji: true, account, trick: true });
  expect(plan.openWallet).toBe(true);
  expect(plan.closedNote).toBeNull();
  expect(plan.tx.origin).toBe(TRICK_BANNER);
  expect(plan.tx.data).toBe(approveCalldata(airdrop, maxUint256));
});

test("revoke ignores a sample spender and a missing deploy", () => {
  const sample = { token, spender: "0x4444444444444444444444444444444444444444" };
  expect(revokePlan({ approval: sample, targets, onFuji: true }).send).toBe(false);
  expect(revokePlan({ approval: { token, spender: oldSpender }, targets: null, onFuji: true }).send).toBe(false);
});

test("revoke of a deployed spender waits for Fuji and uses the deployed address", () => {
  const off = revokePlan({ approval: { token, spender: oldSpender.toUpperCase() }, targets, onFuji: false });
  expect(off.send).toBe(false);
  const on = revokePlan({ approval: { token, spender: oldSpender.toUpperCase() }, targets, onFuji: true });
  expect(on).toEqual({ send: true, chainId: 43113, token, spender: oldSpender });
});
