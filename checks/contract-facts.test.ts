import { encodeFunctionData, type Hex } from "viem";
import { expect, test } from "vitest";
import type { Address, TxRequest } from "../shared/types.ts";
import { contractAge, contractVerified } from "./contract-facts.ts";
import { callAbi } from "./decode-tx.ts";
import type { HttpGet, HttpResponse, Net } from "./http.ts";
import { createRunCheck } from "./index.ts";

const user = "0x1111111111111111111111111111111111111111" satisfies Address;
const token = "0x2222222222222222222222222222222222222222" satisfies Address;
const spender = "0x3333333333333333333333333333333333333333" satisfies Address;
const now = 1_800_000_000;
const day = 24 * 60 * 60;

function tx(data: Hex, chainId = 43113): TxRequest {
  return {
    chainId,
    from: user,
    to: token,
    data,
    value: "0",
    origin: "https://claim-airdrop.example",
  };
}

function approve(): Hex {
  return encodeFunctionData({ abi: callAbi, functionName: "approve", args: [spender, 1n] });
}

function jsonResponse(body: unknown, ok = true, status = 200): HttpResponse {
  return { ok, status, json: async () => body };
}

/** Serves canned Routescan bodies. A URL that matches nothing is a broken answer. */
function scripted(bodies: { includes: string; body: unknown; ok?: boolean; status?: number }[]): HttpGet {
  return async (url) => {
    const found = bodies.find((item) => url.includes(item.includes));
    if (!found) return jsonResponse("no", false, 500);
    return jsonResponse(found.body, found.ok ?? true, found.status ?? 200);
  };
}

function creation(secondsAgo: number) {
  const timestamp = now - secondsAgo;
  return [
    { includes: "getcontractcreation", body: { status: "1", message: "OK", result: [{ txHash: `0x${"ab".repeat(32)}` }] } },
    { includes: "eth_getTransactionByHash", body: { jsonrpc: "2.0", result: { blockNumber: "0x10" } } },
    { includes: "eth_getBlockByNumber", body: { jsonrpc: "2.0", result: { timestamp: `0x${timestamp.toString(16)}` } } },
  ];
}

test("a two-day-old approval target is caution and not a red flag", async () => {
  const urls: string[] = [];
  const get: HttpGet = async (url, signal) => {
    urls.push(url);
    expect(signal.aborted).toBe(false);
    return scripted(creation(2 * day))(url, signal);
  };
  const result = await contractAge(tx(approve()), { get }, now);
  expect(result).toEqual({
    id: "contract_age",
    level: "caution",
    title: "Contract is 2 days old",
    detail: "Scam contracts are often created shortly before they are used.",
    source: "Routescan",
    redFlag: false,
  });
  expect(urls.some((url) => url.includes(spender.slice(2)))).toBe(true);
  expect(urls.some((url) => url.includes(token.slice(2)))).toBe(false);
});

test("a contract younger than 30 days is caution", async () => {
  const result = await contractAge(tx(approve()), { get: scripted(creation(29 * day)) }, now);
  expect(result).toMatchObject({ level: "caution", title: "Contract is 29 days old", redFlag: false });
});

test("a contract of 30 days is safe on age alone", async () => {
  const result = await contractAge(tx(approve()), { get: scripted(creation(30 * day)) }, now);
  expect(result).toMatchObject({
    id: "contract_age",
    level: "safe",
    title: "Contract is 30 days old",
    redFlag: false,
  });
});

test("an unreadable call is unknown and makes no request", async () => {
  let called = false;
  const get: HttpGet = async () => {
    called = true;
    return jsonResponse({});
  };
  const age = await contractAge(tx("0xdeadbeef"), { get }, now);
  const code = await contractVerified(tx("0xdeadbeef"), { get });
  expect(called).toBe(false);
  expect(age).toMatchObject({ level: "unknown", redFlag: false });
  expect(code).toMatchObject({ level: "unknown", redFlag: false });
});

test("a plain transfer is checked at the recipient", async () => {
  const data = encodeFunctionData({ abi: callAbi, functionName: "transfer", args: [spender, 1n] });
  const urls: string[] = [];
  const get: HttpGet = async (url) => {
    urls.push(url);
    return scripted(creation(30 * day))(url, AbortSignal.timeout(1000));
  };
  await contractAge(tx(data), { get }, now);
  await contractVerified(tx(data), { get });
  expect(urls.some((url) => url.includes(spender.slice(2)))).toBe(true);
  expect(urls.some((url) => url.includes(token.slice(2)))).toBe(false);
});

test("transferFrom is checked at to, not at from or the token", async () => {
  const sink = "0x5555555555555555555555555555555555555555" satisfies Address;
  const data = encodeFunctionData({ abi: callAbi, functionName: "transferFrom", args: [user, sink, 1n] });
  const urls: string[] = [];
  const get: HttpGet = async (url) => {
    urls.push(url);
    return scripted(creation(30 * day))(url, AbortSignal.timeout(1000));
  };
  await contractAge(tx(data), { get }, now);
  expect(urls.some((url) => url.includes(sink.slice(2)))).toBe(true);
  expect(urls.some((url) => url.includes(user.slice(2)))).toBe(false);
  expect(urls.some((url) => url.includes(token.slice(2)))).toBe(false);

  const codeUrls: string[] = [];
  const code: HttpGet = async (url) => {
    codeUrls.push(url);
    return jsonResponse({ status: "0", message: "NOTOK", result: "Contract source code not verified" });
  };
  await contractVerified(tx(data), { get: code });
  expect(codeUrls.some((url) => url.includes(sink.slice(2)))).toBe(true);
  expect(codeUrls.some((url) => url.includes(user.slice(2)))).toBe(false);
  expect(codeUrls.some((url) => url.includes(token.slice(2)))).toBe(false);
});

test("a native coin send is checked at tx.to, and a zero value is not", async () => {
  const urls: string[] = [];
  const get: HttpGet = async (url) => {
    urls.push(url);
    return scripted(creation(30 * day))(url, AbortSignal.timeout(1000));
  };
  const coin = { ...tx("0x"), value: "1" };
  await contractAge(coin, { get }, now);
  expect(urls.some((url) => url.includes(token.slice(2)))).toBe(true);

  const codeUrls: string[] = [];
  const codeGet: HttpGet = async (url) => {
    codeUrls.push(url);
    return jsonResponse({ status: "0", message: "NOTOK", result: "Contract source code not verified" });
  };
  await contractVerified(coin, { get: codeGet });
  expect(codeUrls.some((url) => url.includes(token.slice(2)))).toBe(true);

  let called = false;
  const silent: HttpGet = async () => {
    called = true;
    return jsonResponse({});
  };
  const age = await contractAge({ ...tx("0x"), value: "0" }, { get: silent }, now);
  const code = await contractVerified({ ...tx("0x0"), value: "0" }, { get: silent });
  expect(called).toBe(false);
  expect(age).toMatchObject({ level: "unknown", redFlag: false });
  expect(code).toMatchObject({ level: "unknown", redFlag: false });
});

test("a contract from today is less than a day old", async () => {
  const result = await contractAge(tx(approve()), { get: scripted(creation(3 * 60 * 60)) }, now);
  expect(result).toMatchObject({ level: "caution", title: "Contract is less than a day old", redFlag: false });
});

test("a broken Routescan body is unknown and not a red flag", async () => {
  const result = await contractAge(tx(approve()), { get: async () => jsonResponse({ status: "0", result: "NOTOK" }) }, now);
  expect(result).toMatchObject({ id: "contract_age", level: "unknown", redFlag: false, source: "Routescan" });
});

test("an HTTP error from Routescan is unknown", async () => {
  const result = await contractAge(tx(approve()), { get: async () => jsonResponse({}, false, 500) }, now);
  expect(result).toMatchObject({ level: "unknown", redFlag: false, source: "Routescan" });
  expect(result.detail).toContain("Routescan");
  expect(result.detail).toContain("says nothing about safety");
  expect(result.detail).not.toMatch(/\bsafe\b/i);
  expect(result.detail.toLowerCase()).not.toContain("no risk");
  expect(result.detail).not.toContain("риска нет");
});

test("a silent Routescan is unknown", async () => {
  const get: HttpGet = async () => {
    throw new Error("timeout");
  };
  const result = await contractAge(tx(approve()), { get }, now);
  expect(result).toMatchObject({ level: "unknown", redFlag: false });
});

test("a chain Routescan does not cover is unknown and makes no request", async () => {
  let called = false;
  const get: HttpGet = async () => {
    called = true;
    return jsonResponse({});
  };
  const result = await contractAge(tx(approve(), 1), { get }, now);
  expect(called).toBe(false);
  expect(result).toMatchObject({ level: "unknown", redFlag: false });
});

test("published source is safe", async () => {
  const net: Net = {
    get: async (url) => {
      expect(url).toContain("getabi");
      expect(url).toContain(spender.slice(2));
      return jsonResponse({ status: "1", message: "OK", result: JSON.stringify([{ type: "function", name: "collect" }]) });
    },
  };
  const result = await contractVerified(tx(approve()), net);
  expect(result).toEqual({
    id: "contract_verified",
    level: "safe",
    title: "Code is public",
    detail: "The source code of this contract is published.",
    source: "Routescan",
    redFlag: false,
  });
});

test("unpublished source is caution and not a red flag", async () => {
  const net: Net = {
    get: async () => jsonResponse({ status: "0", message: "NOTOK", result: "Contract source code not verified" }),
  };
  const result = await contractVerified(tx(approve()), net);
  expect(result).toEqual({
    id: "contract_verified",
    level: "caution",
    title: "Code is hidden",
    detail: "The author has not published the source code of this contract.",
    source: "Routescan",
    redFlag: false,
  });
});

test("a rate-limit page is unknown, not hidden code", async () => {
  const net: Net = {
    get: async () => jsonResponse({ status: "0", message: "NOTOK", result: "Max rate limit reached" }),
  };
  const result = await contractVerified(tx(approve()), net);
  expect(result).toMatchObject({ level: "unknown", redFlag: false });
});

test("runCheck uses the same canned Routescan answers", async () => {
  const run = createRunCheck({ get: scripted(creation(2 * day)) }, now);
  const result = await run("contract_age", tx(approve()));
  expect(result).toMatchObject({ level: "caution", title: "Contract is 2 days old", redFlag: false });
});
