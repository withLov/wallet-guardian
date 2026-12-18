import { encodeFunctionData, maxUint256, type Hex } from "viem";
import { expect, test } from "vitest";
import type { Address, TxRequest } from "../shared/types.ts";
import { callAbi } from "./decode-tx.ts";
import { runCheck } from "./index.ts";

const user = "0x1111111111111111111111111111111111111111" satisfies Address;
const token = "0x2222222222222222222222222222222222222222" satisfies Address;
const spender = "0x3333333333333333333333333333333333333333" satisfies Address;
const recipient = "0x4444444444444444444444444444444444444444" satisfies Address;

function tx(data: Hex, value = "0"): TxRequest {
  return {
    chainId: 43113,
    from: user,
    to: token,
    data,
    value,
    origin: "https://claim-airdrop.example",
  };
}

test("unlimited approve is a red flag", async () => {
  const data = encodeFunctionData({
    abi: callAbi,
    functionName: "approve",
    args: [spender, maxUint256],
  });
  expect(data).toMatch(/^0x095ea7b3[0-9a-f]{128}$/);
  expect(maxUint256).toBe(
    115792089237316195423570985008687907853269984665640564039457584007913129639935n,
  );

  const result = await runCheck("decode_tx", tx(data));
  expect(result).toMatchObject({
    id: "decode_tx",
    level: "danger",
    title: "Full access to all of this token",
    source: "Transaction data",
    redFlag: true,
  });
});

test("a small approve is limited and not a red flag", async () => {
  const data = encodeFunctionData({
    abi: callAbi,
    functionName: "approve",
    args: [spender, 25_000_000n],
  });
  const result = await runCheck("decode_tx", tx(data));
  expect(result).toMatchObject({
    id: "decode_tx",
    level: "safe",
    title: "Limited token approval",
    redFlag: false,
  });
  expect(result.detail).toContain("25000000");
});

test("an unlimited increaseAllowance is a red flag", async () => {
  const data = encodeFunctionData({
    abi: callAbi,
    functionName: "increaseAllowance",
    args: [spender, maxUint256],
  });
  expect(data.startsWith("0x39509351")).toBe(true);
  const result = await runCheck("decode_tx", tx(data));
  expect(result).toMatchObject({ level: "danger", redFlag: true });
});

test("setApprovalForAll grants the whole collection", async () => {
  const data = encodeFunctionData({
    abi: callAbi,
    functionName: "setApprovalForAll",
    args: [spender, true],
  });
  expect(data.startsWith("0xa22cb465")).toBe(true);
  const result = await runCheck("decode_tx", tx(data));
  expect(result).toMatchObject({
    level: "danger",
    title: "Full access to this whole collection",
    redFlag: true,
  });
});

test("a plain transfer does not grant access", async () => {
  const data = encodeFunctionData({
    abi: callAbi,
    functionName: "transfer",
    args: [recipient, 1_000_000n],
  });
  expect(data.startsWith("0xa9059cbb")).toBe(true);
  const result = await runCheck("decode_tx", tx(data));
  expect(result).toMatchObject({
    level: "safe",
    title: "This sends tokens",
    redFlag: false,
  });
});

function saysNothing(detail: string): void {
  expect(detail).toContain("Transaction data");
  expect(detail).toContain("says nothing about safety");
  expect(detail).not.toMatch(/\bsafe\b/i);
  expect(detail.toLowerCase()).not.toContain("no risk");
  expect(detail).not.toContain("риска нет");
}

test("an unknown call is unknown and not a red flag", async () => {
  const result = await runCheck("decode_tx", tx("0xdeadbeef"));
  expect(result).toMatchObject({
    id: "decode_tx",
    level: "unknown",
    redFlag: false,
    source: "Transaction data",
  });
  saysNothing(result.detail);
});

test("empty call data is unknown and not a red flag", async () => {
  const result = await runCheck("decode_tx", tx("0x"));
  expect(result).toMatchObject({ level: "unknown", redFlag: false });
  saysNothing(result.detail);
});


