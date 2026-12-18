// Routescan's Etherscan-compatible API. Errors often come back as HTTP 200.
import { isRecord } from "./http.ts";

const BASE: Record<number, string> = {
  43113: "https://api.routescan.io/v2/network/testnet/evm/43113/etherscan/api",
  43114: "https://api.routescan.io/v2/network/mainnet/evm/43114/etherscan/api",
};

export function routescanUrl(chainId: number, params: Record<string, string>): string | null {
  const base = BASE[chainId];
  if (!base) return null;
  const url = new URL(base);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, value);
  return url.toString();
}

export function readCreationHash(body: unknown): string | null {
  if (!isRecord(body) || String(body.status ?? "") !== "1" || !Array.isArray(body.result)) return null;
  const row = body.result[0];
  if (!isRecord(row) || typeof row.txHash !== "string") return null;
  return /^0x[\da-fA-F]{64}$/.test(row.txHash) ? row.txHash : null;
}

/** Block number from an `eth_getTransactionByHash` proxy response. */
export function readBlockNumber(body: unknown): string | null {
  if (!isRecord(body) || !isRecord(body.result)) return null;
  const block = body.result.blockNumber;
  return typeof block === "string" && /^0x[\da-fA-F]+$/.test(block) ? block : null;
}

/** Unix seconds from an `eth_getBlockByNumber` proxy response. */
export function readTimestamp(body: unknown): number | null {
  if (!isRecord(body) || !isRecord(body.result)) return null;
  const timestamp = body.result.timestamp;
  if (typeof timestamp !== "string" || !/^0x[\da-fA-F]+$/.test(timestamp)) return null;
  const seconds = Number(BigInt(timestamp));
  return Number.isSafeInteger(seconds) && seconds > 0 ? seconds : null;
}

/** "public" only when the body contains an ABI. "hidden" only for the not-verified answer. */
export function readSourceCode(body: unknown): "public" | "hidden" | "bad" {
  if (!isRecord(body)) return "bad";
  const status = String(body.status ?? "");
  const result = body.result;
  if (status === "1" && typeof result === "string") {
    try {
      const parsed: unknown = JSON.parse(result);
      return Array.isArray(parsed) ? "public" : "bad";
    } catch {
      return "bad";
    }
  }
  if (status === "0" && typeof result === "string" && /source code not verified/i.test(result)) return "hidden";
  return "bad";
}
