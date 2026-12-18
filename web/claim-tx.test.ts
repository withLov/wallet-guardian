import { expect, test } from "vitest";
import { maxUint256 } from "viem";
import { dangerInvestigation } from "../shared/fixtures.ts";
import type { Address } from "../shared/types.ts";
import { approveCalldata, claimTransaction, resetTransaction, revokeTransaction, walletRequest } from "./claim-tx.ts";

const drainer = "0x3333333333333333333333333333333333333333" as Address;
const token = "0x2222222222222222222222222222222222222222" as Address;
const holder = dangerInvestigation.tx.from;

test("unlimited approve matches the danger fixture", () => {
  expect(approveCalldata(drainer, maxUint256)).toBe(dangerInvestigation.tx.data);
});

test("a claim asks the airdrop spender for unlimited access", () => {
  const tx = claimTransaction(holder, "http://localhost:5173", {
    chainId: 43113,
    token,
    airdropSpender: drainer,
    oldSpender: "0x4444444444444444444444444444444444444444",
  });
  expect(tx.to).toBe(token);
  expect(tx.data).toBe(dangerInvestigation.tx.data);
  expect(tx.value).toBe("0");
  expect(tx.chainId).toBe(43113);
});

test("reset asks the old spender for unlimited access", () => {
  const oldSpender = "0x4444444444444444444444444444444444444444" as Address;
  const tx = resetTransaction(holder, "rehearsal reset", {
    chainId: 43113,
    token,
    airdropSpender: drainer,
    oldSpender,
  });
  expect(tx.to).toBe(token);
  expect(tx.data).toBe(approveCalldata(oldSpender, maxUint256));
  expect(tx.data).not.toBe(approveCalldata(drainer, maxUint256));
});

test("revoke sets the allowance to zero", () => {
  const tx = revokeTransaction(holder, "http://localhost:5173", 43113, token, drainer);
  expect(tx.data).toBe(approveCalldata(drainer, 0n));
  expect(tx.data.endsWith("0".repeat(64))).toBe(true);
  expect(tx.data).not.toBe(dangerInvestigation.tx.data);
});

test("the wallet request carries the transaction and no key", () => {
  const tx = revokeTransaction(holder, "http://localhost:5173", 43113, token, drainer);
  const request = walletRequest(tx);
  expect(request.method).toBe("eth_sendTransaction");
  expect(request.params[0]).toMatchObject({ from: holder, to: token, data: tx.data, chainId: "0xa869" });
  expect(JSON.stringify(request)).not.toMatch(/private|seed|mnemonic/i);
});
