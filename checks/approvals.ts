// Open ERC-20 approvals on Fuji only. Logs say what was granted; allowance() says what is still open.
import { decodeFunctionResult, encodeFunctionData, formatUnits, maxUint256, type Hex } from "viem";
import type { Address, TokenApproval } from "../shared/types.ts";
import { CHECK_TIMEOUT_MS, isRecord, type Net } from "./http.ts";
import { routescanUrl } from "./routescan.ts";

const FUJI_CHAIN_ID = 43113;
const FUJI_RPC = "https://api.avax-test.network/ext/bc/C/rpc";
const APPROVAL_TOPIC = "0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925";
const ZERO = "0x0000000000000000000000000000000000000000" satisfies Address;
const UNREAD = "The approval list could not be read, so this says nothing about the wallet.";

const readAbi = [
  {
    type: "function",
    name: "allowance",
    stateMutability: "view",
    inputs: [
      { name: "owner", type: "address" },
      { name: "spender", type: "address" },
    ],
    outputs: [{ name: "", type: "uint256" }],
  },
  {
    type: "function",
    name: "decimals",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "uint8" }],
  },
  {
    type: "function",
    name: "symbol",
    stateMutability: "view",
    inputs: [],
    outputs: [{ name: "", type: "string" }],
  },
] as const;

interface Pair {
  token: Address;
  spender: Address;
}

function isAddress(value: string): value is Address {
  return /^0x[\da-fA-F]{40}$/.test(value);
}

function unknownRow(chainId: number, token: Address, spender: Address, reason: string): TokenApproval {
  return {
    chainId,
    token,
    tokenSymbol: "unknown",
    spender,
    allowance: "unknown",
    level: "unknown",
    reason,
  };
}

function topicAddress(address: Address): string {
  return `0x${"0".repeat(24)}${address.slice(2).toLowerCase()}`;
}

function addressFromTopic(topic: unknown): Address | null {
  if (typeof topic !== "string" || !/^0x[\da-fA-F]{64}$/.test(topic)) return null;
  const address = `0x${topic.slice(-40)}`;
  return isAddress(address) ? address : null;
}

function readPairs(body: unknown): { ok: true; pairs: Pair[] } | { ok: false } {
  if (!isRecord(body)) return { ok: false };
  const status = String(body.status ?? "");
  const message = String(body.message ?? "");
  if (status === "0" && /no records/i.test(message)) return { ok: true, pairs: [] };
  if (status !== "1" || !Array.isArray(body.result)) return { ok: false };

  const pairs = new Map<string, Pair>();
  for (const item of body.result) {
    if (!isRecord(item) || typeof item.address !== "string" || !isAddress(item.address)) continue;
    if (!Array.isArray(item.topics)) continue;
    const spender = addressFromTopic(item.topics[2]);
    if (!spender) continue;
    pairs.set(`${item.address.toLowerCase()}:${spender.toLowerCase()}`, { token: item.address, spender });
  }
  return { ok: true, pairs: [...pairs.values()] };
}

async function ethCall(net: Net, to: Address, data: Hex, signal: AbortSignal): Promise<Hex | null> {
  if (!net.post) return null;
  const response = await net.post(
    FUJI_RPC,
    { jsonrpc: "2.0", id: 1, method: "eth_call", params: [{ to, data }, "latest"] },
    signal,
  );
  if (!response.ok) return null;
  const body: unknown = await response.json();
  if (!isRecord(body) || body.error || typeof body.result !== "string" || !/^0x[\da-fA-F]*$/.test(body.result)) return null;
  return body.result as Hex;
}

function decodeUint(data: Hex, functionName: "allowance" | "decimals"): bigint | null {
  try {
    const value: unknown = decodeFunctionResult({ abi: readAbi, functionName, data });
    if (typeof value === "bigint") return value;
    if (typeof value === "number" && Number.isInteger(value) && value >= 0) return BigInt(value);
    return null;
  } catch {
    return null;
  }
}

function decodeSymbol(data: Hex): string {
  try {
    const value: unknown = decodeFunctionResult({ abi: readAbi, functionName: "symbol", data });
    return typeof value === "string" && value.length > 0 ? value : "unknown";
  } catch {
    return "unknown";
  }
}

async function readPair(net: Net, chainId: number, owner: Address, pair: Pair, signal: AbortSignal): Promise<TokenApproval | null> {
  const missed = unknownRow(chainId, pair.token, pair.spender, "The current allowance could not be read, so this says nothing about safety.");
  try {
    const allowanceData = encodeFunctionData({ abi: readAbi, functionName: "allowance", args: [owner, pair.spender] });
    const decimalsData = encodeFunctionData({ abi: readAbi, functionName: "decimals" });
    const symbolData = encodeFunctionData({ abi: readAbi, functionName: "symbol" });
    const [allowanceHex, decimalsHex, symbolHex] = await Promise.all([
      ethCall(net, pair.token, allowanceData, signal),
      ethCall(net, pair.token, decimalsData, signal),
      ethCall(net, pair.token, symbolData, signal),
    ]);
    const raw = allowanceHex ? decodeUint(allowanceHex, "allowance") : null;
    if (raw === null) return missed;
    if (raw === 0n) return null;

    const decimalsValue = decimalsHex ? decodeUint(decimalsHex, "decimals") : null;
    const decimals = decimalsValue !== null && decimalsValue <= 36n ? Number(decimalsValue) : null;
    const unlimited = raw === maxUint256;
    return {
      chainId,
      token: pair.token,
      tokenSymbol: symbolHex ? decodeSymbol(symbolHex) : "unknown",
      spender: pair.spender,
      allowance: unlimited ? "unlimited" : decimals === null ? raw.toString() : formatUnits(raw, decimals),
      level: unlimited ? "danger" : "caution",
      reason: unlimited ? "Unlimited approval is still open." : "A limited approval is still open.",
    };
  } catch {
    return missed;
  }
}

/** Fuji approvals. A failed scan is one unknown row. An empty list means the log really had no records. */
export async function collectApprovals(chainId: number, owner: Address, net: Net): Promise<TokenApproval[]> {
  try {
    if (chainId !== FUJI_CHAIN_ID || !isAddress(owner)) return [unknownRow(chainId, ZERO, ZERO, UNREAD)];
    const logsUrl = routescanUrl(chainId, {
      module: "logs",
      action: "getLogs",
      fromBlock: "0",
      toBlock: "latest",
      topic0: APPROVAL_TOPIC,
      topic1: topicAddress(owner),
      topic0_1_opr: "and",
      page: "1",
      offset: "100",
    });
    if (!logsUrl) return [unknownRow(chainId, ZERO, ZERO, UNREAD)];

    const signal = AbortSignal.timeout(CHECK_TIMEOUT_MS);
    const response = await net.get(logsUrl, signal);
    if (!response.ok) return [unknownRow(chainId, ZERO, ZERO, UNREAD)];
    const parsed = readPairs(await response.json());
    if (!parsed.ok) return [unknownRow(chainId, ZERO, ZERO, UNREAD)];
    const rows = await Promise.all(parsed.pairs.map((pair) => readPair(net, chainId, owner, pair, signal)));
    return rows.filter((row): row is TokenApproval => row !== null);
  } catch {
    return [unknownRow(chainId, ZERO, ZERO, UNREAD)];
  }
}
