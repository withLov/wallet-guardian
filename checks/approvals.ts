// Old ERC-20 approvals. Logs say what was granted; allowance() says what is still open.
import { decodeFunctionResult, encodeFunctionData, formatUnits, maxUint256, type Hex } from "viem";
import type { Address, TokenApproval } from "../shared/types.ts";
import { CHECK_TIMEOUT_MS, isRecord, type Net } from "./http.ts";
import { routescanUrl } from "./routescan.ts";

const APPROVAL_TOPIC = "0x8c5be1e5ebec7d5bd14f71427d1e84f3dd0314c0f7b2291e5b200ac8c7c3b925";
const FUJI_RPC = "https://api.avax-test.network/ext/bc/C/rpc";
const MAINNET_RPC = "https://api.avax.network/ext/bc/C/rpc";
const ZERO = "0x0000000000000000000000000000000000000000" satisfies Address;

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

export type ApprovalScan =
  | { status: "ready"; approvals: TokenApproval[] }
  | { status: "unknown"; reason: string };

interface Pair {
  token: Address;
  spender: Address;
}

function isAddress(value: string): value is Address {
  return /^0x[\da-fA-F]{40}$/.test(value);
}

function rpcFor(chainId: number): string | null {
  if (chainId === 43113) return FUJI_RPC;
  if (chainId === 43114) return MAINNET_RPC;
  return null;
}

function topicAddress(address: Address): string {
  return `0x${"0".repeat(24)}${address.slice(2).toLowerCase()}`;
}

function addressFromTopic(topic: unknown): Address | null {
  if (typeof topic !== "string" || !/^0x[\da-fA-F]{64}$/.test(topic)) return null;
  const address = `0x${topic.slice(-40)}`;
  return isAddress(address) ? address : null;
}

function readLogPairs(body: unknown): { status: "ready"; pairs: Pair[] } | { status: "unknown"; reason: string } {
  if (!isRecord(body)) return { status: "unknown", reason: "The approval log could not be read, so this says nothing about the wallet." };
  const status = String(body.status ?? "");
  const message = String(body.message ?? "");
  if (status === "0" && /no (records|logs)/i.test(message)) return { status: "ready", pairs: [] };
  if (status !== "1" || !Array.isArray(body.result)) {
    return { status: "unknown", reason: "The approval log could not be read, so this says nothing about the wallet." };
  }

  const pairs = new Map<string, Pair>();
  for (const item of body.result) {
    if (!isRecord(item) || typeof item.address !== "string" || !isAddress(item.address)) continue;
    if (!Array.isArray(item.topics)) continue;
    const spender = addressFromTopic(item.topics[2]);
    if (!spender) continue;
    pairs.set(`${item.address.toLowerCase()}:${spender.toLowerCase()}`, { token: item.address, spender });
  }
  return { status: "ready", pairs: [...pairs.values()] };
}

async function ethCall(net: Net, rpc: string, to: Address, data: Hex, signal: AbortSignal): Promise<Hex | null> {
  if (!net.post) return null;
  const response = await net.post(
    rpc,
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
    return typeof value === "string" ? value : "";
  } catch {
    return "";
  }
}

function amountText(raw: bigint, decimals: number | null): string {
  if (raw === maxUint256) return "unlimited";
  if (decimals === null) return raw.toString();
  return formatUnits(raw, decimals);
}

async function readPair(net: Net, rpc: string, chainId: number, owner: Address, pair: Pair, signal: AbortSignal): Promise<TokenApproval | null> {
  try {
    const allowanceData = encodeFunctionData({ abi: readAbi, functionName: "allowance", args: [owner, pair.spender] });
    const decimalsData = encodeFunctionData({ abi: readAbi, functionName: "decimals" });
    const symbolData = encodeFunctionData({ abi: readAbi, functionName: "symbol" });
    const [allowanceHex, decimalsHex, symbolHex] = await Promise.all([
      ethCall(net, rpc, pair.token, allowanceData, signal),
      ethCall(net, rpc, pair.token, decimalsData, signal),
      ethCall(net, rpc, pair.token, symbolData, signal),
    ]);
    const raw = allowanceHex ? decodeUint(allowanceHex, "allowance") : null;
    if (raw === null) {
      return {
        chainId,
        token: pair.token,
        tokenSymbol: "",
        spender: pair.spender,
        allowance: "unknown",
        level: "unknown",
        reason: "The current allowance could not be read, so this says nothing about safety.",
      };
    }
    if (raw === 0n) return null;
    const decimalsValue = decimalsHex ? decodeUint(decimalsHex, "decimals") : null;
    const decimals = decimalsValue !== null && decimalsValue <= 36n ? Number(decimalsValue) : null;
    const unlimited = raw === maxUint256;
    return {
      chainId,
      token: pair.token,
      tokenSymbol: symbolHex ? decodeSymbol(symbolHex) : "",
      spender: pair.spender,
      allowance: amountText(raw, decimals),
      level: unlimited ? "danger" : "caution",
      reason: unlimited
        ? "Unlimited approval is still open."
        : decimals === null
          ? "A limited approval is still open. The amount is in raw token units."
          : "A limited approval is still open.",
    };
  } catch {
    return {
      chainId,
      token: pair.token,
      tokenSymbol: "",
      spender: pair.spender,
      allowance: "unknown",
      level: "unknown",
      reason: "The current allowance could not be read, so this says nothing about safety.",
    };
  }
}

export async function readApprovals(chainId: number, owner: Address, net: Net): Promise<ApprovalScan> {
  if (!isAddress(owner)) return { status: "unknown", reason: "The owner address could not be read, so this says nothing about the wallet." };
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
  const rpc = rpcFor(chainId);
  if (!logsUrl || !rpc) return { status: "unknown", reason: "This chain has no approval source here, so this says nothing about the wallet." };

  const signal = AbortSignal.timeout(CHECK_TIMEOUT_MS);
  try {
    const response = await net.get(logsUrl, signal);
    if (!response.ok) return { status: "unknown", reason: "The approval log could not be read, so this says nothing about the wallet." };
    const parsed = readLogPairs(await response.json());
    if (parsed.status === "unknown") return parsed;
    const rows = await Promise.all(parsed.pairs.map((pair) => readPair(net, rpc, chainId, owner, pair, signal)));
    return { status: "ready", approvals: rows.filter((row): row is TokenApproval => row !== null) };
  } catch {
    return { status: "unknown", reason: "The approval log could not be read, so this says nothing about the wallet." };
  }
}

/** A failed scan is one unknown row. An empty array means the log really had no open approvals. */
export function rowsOf(chainId: number, scan: ApprovalScan): TokenApproval[] {
  if (scan.status === "ready") return scan.approvals;
  return [
    {
      chainId,
      token: ZERO,
      tokenSymbol: "",
      spender: ZERO,
      allowance: "unknown",
      level: "unknown",
      reason: scan.reason,
    },
  ];
}
