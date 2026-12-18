import { encodeFunctionResult, maxUint256 } from "viem";
import { expect, test } from "vitest";
import type { Address } from "../shared/types.ts";
import { collectApprovals } from "./approvals.ts";
import type { HttpPost, HttpResponse, Net } from "./http.ts";

const owner = "0x1111111111111111111111111111111111111111" satisfies Address;
const token = "0x2222222222222222222222222222222222222222" satisfies Address;
const spender = "0x3333333333333333333333333333333333333333" satisfies Address;
const otherToken = "0x5555555555555555555555555555555555555555" satisfies Address;
const otherSpender = "0x6666666666666666666666666666666666666666" satisfies Address;

const word = [{ type: "function", name: "word", outputs: [{ type: "uint256" }], inputs: [], stateMutability: "view" }] as const;
const text = [{ type: "function", name: "text", outputs: [{ type: "string" }], inputs: [], stateMutability: "view" }] as const;

function json(body: unknown, ok = true, status = 200): HttpResponse {
  return { ok, status, json: async () => body };
}

function approvalLog(tokenAddress: Address, spenderAddress: Address) {
  return {
    address: tokenAddress,
    topics: [
      "0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925",
      `0x${"0".repeat(24)}${owner.slice(2).toLowerCase()}`,
      `0x${"0".repeat(24)}${spenderAddress.slice(2).toLowerCase()}`,
    ],
    data: `0x${"f".repeat(64)}`,
  };
}

function fuji(options: { allowance: bigint | null; decimals?: bigint | null; symbol?: string | null; failToken?: Address }): Net {
  const post: HttpPost = async (url, body) => {
    expect(url).toBe("https://api.avax-test.network/ext/bc/C/rpc");
    const call = body as { params: [{ to: string; data: string }] };
    const data = call.params[0].data;
    if (options.failToken && call.params[0].to.toLowerCase() === options.failToken.toLowerCase()) {
      return json({ jsonrpc: "2.0", error: { message: "revert" } });
    }
    if (data.startsWith("0xdd62ed3e")) {
      if (options.allowance === null) return json({ jsonrpc: "2.0", error: { message: "revert" } });
      return json({ jsonrpc: "2.0", result: encodeFunctionResult({ abi: word, functionName: "word", result: options.allowance }) });
    }
    if (data.startsWith("0x313ce567")) {
      if (options.decimals === null) return json({ jsonrpc: "2.0", error: { message: "revert" } });
      return json({
        jsonrpc: "2.0",
        result: encodeFunctionResult({ abi: word, functionName: "word", result: options.decimals ?? 6n }),
      });
    }
    if (options.symbol === null) return json({ jsonrpc: "2.0", error: { message: "revert" } });
    return json({
      jsonrpc: "2.0",
      result: encodeFunctionResult({ abi: text, functionName: "text", result: options.symbol ?? "USDT" }),
    });
  };
  return { get: async () => json({}), post };
}

function withLogs(net: Net, body: unknown, ok = true): Net {
  return { ...net, get: async () => json(body, ok, ok ? 200 : 500) };
}

test("an unlimited open approval is danger", async () => {
  const net = withLogs(fuji({ allowance: maxUint256 }), { status: "1", message: "OK", result: [approvalLog(token, spender)] });
  const rows = await collectApprovals(43113, owner, net);
  expect(rows).toEqual([
    {
      chainId: 43113,
      token,
      tokenSymbol: "USDT",
      spender,
      allowance: "unlimited",
      level: "danger",
      reason: "Unlimited approval is still open.",
    },
  ]);
});

test("a finite approval is caution in token units", async () => {
  const net = withLogs(fuji({ allowance: 25_000_000n }), { status: "1", message: "OK", result: [approvalLog(token, spender)] });
  const rows = await collectApprovals(43113, owner, net);
  expect(rows).toEqual([
    expect.objectContaining({ allowance: "25", level: "caution", tokenSymbol: "USDT" }),
  ]);
  expect(rows[0]?.level).not.toBe("safe");
});

test("a zero allowance is not listed", async () => {
  const net = withLogs(fuji({ allowance: 0n }), { status: "1", message: "OK", result: [approvalLog(token, spender)] });
  await expect(collectApprovals(43113, owner, net)).resolves.toEqual([]);
});

test("no records is an empty list", async () => {
  const net = withLogs(fuji({ allowance: 1n }), { status: "0", message: "No records found", result: [] });
  await expect(collectApprovals(43113, owner, net)).resolves.toEqual([]);
});

test("a broken log is one unknown row, not an empty wallet", async () => {
  const net = withLogs(fuji({ allowance: 1n }), { status: "0", message: "NOTOK", result: "Max rate limit reached" });
  const rows = await collectApprovals(43113, owner, net);
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ level: "unknown", allowance: "unknown" });
});

test("an HTTP error is one unknown row and does not say the wallet is safe", async () => {
  const net: Net = { get: async () => json({}, false, 500) };
  const rows = await collectApprovals(43113, owner, net);
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ level: "unknown", allowance: "unknown" });
  expect(rows[0]?.reason).toContain("Routescan");
  expect(rows[0]?.reason).toContain("says nothing about safety");
  expect(rows[0]?.reason).not.toMatch(/\bsafe\b/i);
  expect(rows[0]?.reason.toLowerCase()).not.toContain("no risk");
});

test("a silent log source is one unknown row, not an empty wallet", async () => {
  const net: Net = {
    get: async () => {
      throw new Error("timeout");
    },
  };
  const rows = await collectApprovals(43113, owner, net);
  expect(rows).toHaveLength(1);
  expect(rows[0]?.level).toBe("unknown");
});

test("another chain is one unknown row and makes no request", async () => {
  let called = false;
  const net: Net = {
    get: async () => {
      called = true;
      return json({});
    },
  };
  const rows = await collectApprovals(43114, owner, net);
  expect(called).toBe(false);
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ chainId: 43114, level: "unknown" });
});

test("one unreadable allowance stays unknown and the other pair remains", async () => {
  const net = withLogs(fuji({ allowance: maxUint256, failToken: otherToken }), {
    status: "1",
    message: "OK",
    result: [approvalLog(token, spender), approvalLog(otherToken, otherSpender)],
  });
  const rows = await collectApprovals(43113, owner, net);
  expect(rows).toEqual([
    expect.objectContaining({ token, spender, allowance: "unlimited", level: "danger" }),
    expect.objectContaining({ token: otherToken, spender: otherSpender, allowance: "unknown", level: "unknown" }),
  ]);
});

test("missing decimals keep the raw amount and a missing symbol is unknown", async () => {
  const net = withLogs(fuji({ allowance: 25_000_000n, decimals: null, symbol: null }), {
    status: "1",
    message: "OK",
    result: [approvalLog(token, spender)],
  });
  const rows = await collectApprovals(43113, owner, net);
  expect(rows).toEqual([
    expect.objectContaining({ allowance: "25000000", level: "caution", tokenSymbol: "unknown" }),
  ]);
});
