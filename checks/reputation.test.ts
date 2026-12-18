import { encodeFunctionData, type Hex } from "viem";
import { expect, test } from "vitest";
import type { Address, TxRequest } from "../shared/types.ts";
import { callAbi } from "./decode-tx.ts";
import type { HttpGet, HttpResponse } from "./http.ts";
import { createRunCheck } from "./index.ts";
import { addressReputation } from "./reputation.ts";

const user = "0x1111111111111111111111111111111111111111" satisfies Address;
const token = "0x2222222222222222222222222222222222222222" satisfies Address;
const spender = "0x3333333333333333333333333333333333333333" satisfies Address;

function tx(data: Hex, chainId = 43114): TxRequest {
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

function json(body: unknown, ok = true): HttpResponse {
  return { ok, status: ok ? 200 : 500, json: async () => body };
}

function goPlus(record: Record<string, string> | null, code: unknown = 1): unknown {
  if (record === null) return { code, message: "OK", result: {} };
  return { code, message: "OK", result: { [spender.toLowerCase()]: record } };
}

test("Fuji makes no request and is unknown", async () => {
  let called = false;
  const get: HttpGet = async () => {
    called = true;
    return json({});
  };
  const result = await addressReputation(tx(approve(), 43113), { get });
  expect(called).toBe(false);
  expect(result).toMatchObject({
    id: "address_reputation",
    level: "unknown",
    redFlag: false,
    source: "GoPlus",
  });
  expect(result.level).not.toBe("safe");
});

test("phishing is danger and a red flag", async () => {
  const get: HttpGet = async (url) => {
    expect(url).toBe(`https://api.gopluslabs.io/api/v1/address_security/${spender}?chain_id=43114`);
    return json(goPlus({ phishing_activities: "1" }));
  };
  const result = await addressReputation(tx(approve()), { get });
  expect(result).toMatchObject({
    level: "danger",
    redFlag: true,
    source: "GoPlus",
  });
  expect(result.detail).toContain("phishing_activities");
});

test("a clean GoPlus record is safe and not a red flag", async () => {
  const clean = {
    phishing_activities: "0",
    stealing_attack: "0",
    honeypot_related_address: "0",
    blacklist_doubt: "0",
    cyber_crime: "0",
    money_laundering: "0",
    darkweb_transactions: "0",
  };
  const result = await addressReputation(tx(approve()), { get: async () => json(goPlus(clean)) });
  expect(result).toEqual({
    id: "address_reputation",
    level: "safe",
    title: "No known scam record",
    detail: "GoPlus returned this address and none of the listed scam flags is set.",
    source: "GoPlus",
    redFlag: false,
  });
  expect(result.title).not.toBe("Safe");
});

test("a broken body is unknown and does not say there is no scam", async () => {
  const result = await addressReputation(tx(approve()), { get: async () => json({ code: 0, result: "NOTOK" }) });
  expect(result).toMatchObject({ level: "unknown", redFlag: false });
  expect(result.title).not.toBe("No known scam record");
  expect(result.detail.toLowerCase()).not.toContain("no scam");
});

test("silence is unknown and does not say there is no scam", async () => {
  const get: HttpGet = async () => {
    throw new Error("timeout");
  };
  const result = await addressReputation(tx(approve()), { get });
  expect(result).toMatchObject({ level: "unknown", redFlag: false });
  expect(result.title).not.toBe("No known scam record");
  expect(result.detail.toLowerCase()).not.toContain("no scam");
});

test("a transfer on Fuji makes no request", async () => {
  const data = encodeFunctionData({ abi: callAbi, functionName: "transfer", args: [spender, 1n] });
  let called = false;
  const get: HttpGet = async () => {
    called = true;
    return json({});
  };
  const result = await addressReputation(tx(data, 43113), { get });
  expect(called).toBe(false);
  expect(result).toMatchObject({ level: "unknown", redFlag: false });
});

test("a transfer on a mainnet asks GoPlus about the recipient", async () => {
  const data = encodeFunctionData({ abi: callAbi, functionName: "transfer", args: [spender, 1n] });
  const get: HttpGet = async (url) => {
    expect(url).toBe(`https://api.gopluslabs.io/api/v1/address_security/${spender}?chain_id=43114`);
    expect(url).not.toContain(token.slice(2));
    return json(goPlus({ phishing_activities: "0" }));
  };
  const result = await addressReputation(tx(data), { get });
  expect(result).toMatchObject({ level: "safe", redFlag: false });
});

function saysNothing(detail: string): void {
  expect(detail).toContain("GoPlus");
  expect(detail).toContain("says nothing about safety");
  expect(detail).not.toMatch(/\bsafe\b/i);
  expect(detail.toLowerCase()).not.toContain("no risk");
  expect(detail).not.toContain("риска нет");
}

test("an HTTP error and an unreadable call stay unknown", async () => {
  const http = await addressReputation(tx(approve()), { get: async () => json({}, false) });
  expect(http).toMatchObject({ level: "unknown", redFlag: false });
  saysNothing(http.detail);

  let called = false;
  const unread = await addressReputation(tx("0xdeadbeef"), {
    get: async () => {
      called = true;
      return json({});
    },
  });
  expect(called).toBe(false);
  expect(unread).toMatchObject({ level: "unknown", redFlag: false });
  saysNothing(unread.detail);
});

test("runCheck uses the canned GoPlus answer", async () => {
  const run = createRunCheck({ get: async () => json(goPlus({ phishing_activities: "1" })) });
  const result = await run("address_reputation", tx(approve()));
  expect(result).toMatchObject({ level: "danger", redFlag: true });
});
