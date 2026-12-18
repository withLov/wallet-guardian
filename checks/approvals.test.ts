import { encodeFunctionResult, maxUint256 } from "viem";
import { expect, test } from "vitest";
import type { Address } from "../shared/types.ts";
import { readApprovals } from "./approvals.ts";
import type { HttpPost, HttpResponse, Net } from "./http.ts";
import { createListApprovals } from "./index.ts";

const owner = "0x1111111111111111111111111111111111111111" satisfies Address;
const token = "0x2222222222222222222222222222222222222222" satisfies Address;
const spender = "0x3333333333333333333333333333333333333333" satisfies Address;

const word = [{ type: "function", name: "word", outputs: [{ type: "uint256" }], inputs: [], stateMutability: "view" }] as const;
const text = [{ type: "function", name: "text", outputs: [{ type: "string" }], inputs: [], stateMutability: "view" }] as const;

function json(body: unknown, ok = true, status = 200): HttpResponse {
  return { ok, status, json: async () => body };
}

function log(tokenAddress: Address, spenderAddress: Address) {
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

function chain(allowance: bigint | null, decimals = 6n, symbol = "USDT"): Net {
  const post: HttpPost = async (url, body) => {
    expect(url).toBe("https://api.avax-test.network/ext/bc/C/rpc");
    const call = body as { params: [{ data: string }] };
    const data = call.params[0].data;
    if (allowance === null) return json({ jsonrpc: "2.0", error: { message: "revert" } });
    if (data.startsWith("0xdd62ed3e")) {
      return json({ jsonrpc: "2.0", result: encodeFunctionResult({ abi: word, functionName: "word", result: allowance }) });
    }
    if (data.startsWith("0x313ce567")) {
      return json({ jsonrpc: "2.0", result: encodeFunctionResult({ abi: word, functionName: "word", result: decimals }) });
    }
    return json({ jsonrpc: "2.0", result: encodeFunctionResult({ abi: text, functionName: "text", result: symbol }) });
  };
  return { get: async () => json({}), post };
}

function withLogs(net: Net, body: unknown, checkUrl?: (url: string) => void): Net {
  return {
    ...net,
    get: async (url) => {
      checkUrl?.(url);
      return json(body);
    },
  };
}

test("an unlimited open approval is danger", async () => {
  const net = withLogs(chain(maxUint256), { status: "1", message: "OK", result: [log(token, spender)] }, (url) => {
    expect(url).toContain("module=logs");
    expect(url).toContain("fromBlock=0");
    expect(url).toContain("toBlock=latest");
    expect(url).toContain("topic0_1_opr=and");
    expect(url).toContain(`topic1=0x${"0".repeat(24)}${owner.slice(2).toLowerCase()}`);
  });
  const rows = await createListApprovals(net)(43113, owner);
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

test("a limited approval stays caution and uses token units", async () => {
  const net = withLogs(chain(25_000_000n), { status: "1", message: "OK", result: [log(token, spender)] });
  const rows = await createListApprovals(net)(43113, owner);
  expect(rows).toEqual([
    expect.objectContaining({ allowance: "25", level: "caution", tokenSymbol: "USDT", reason: "A limited approval is still open." }),
  ]);
});

test("a revoked approval is left out of a successful scan", async () => {
  const net = withLogs(chain(0n), { status: "1", message: "OK", result: [log(token, spender)] });
  await expect(createListApprovals(net)(43113, owner)).resolves.toEqual([]);
  await expect(readApprovals(43113, owner, net)).resolves.toEqual({ status: "ready", approvals: [] });
});

test("no log records is an empty wallet, not an error", async () => {
  const net = withLogs(chain(1n), { status: "0", message: "No records found", result: [] });
  await expect(readApprovals(43113, owner, net)).resolves.toEqual({ status: "ready", approvals: [] });
  await expect(createListApprovals(net)(43113, owner)).resolves.toEqual([]);
});

test("a broken log response is unknown and not an empty wallet", async () => {
  const net = withLogs(chain(1n), { status: "0", message: "NOTOK", result: "Max rate limit reached" });
  const scan = await readApprovals(43113, owner, net);
  expect(scan.status).toBe("unknown");
  const rows = await createListApprovals(net)(43113, owner);
  expect(rows).toHaveLength(1);
  expect(rows[0]).toMatchObject({ level: "unknown", allowance: "unknown" });
  expect(rows).not.toEqual([]);
});

test("a silent log source is unknown", async () => {
  const net: Net = {
    get: async () => {
      throw new Error("timeout");
    },
  };
  const rows = await createListApprovals(net)(43113, owner);
  expect(rows).toHaveLength(1);
  expect(rows[0]?.level).toBe("unknown");
});

test("a log whose allowance cannot be read stays unknown", async () => {
  const net = withLogs(chain(null), { status: "1", message: "OK", result: [log(token, spender)] });
  const rows = await createListApprovals(net)(43113, owner);
  expect(rows).toEqual([
    expect.objectContaining({
      token,
      spender,
      allowance: "unknown",
      level: "unknown",
    }),
  ]);
});
