// Contract age and published source. Both use Routescan and never touch a wallet.
import { decodeFunctionData } from "viem";
import type { Address, CheckId, CheckResult, TxRequest } from "../shared/types.ts";
import { callAbi } from "./decode-tx.ts";
import { CHECK_TIMEOUT_MS, isRecord, type Net } from "./http.ts";
import { readBlockNumber, readCreationHash, readSourceCode, readTimestamp, routescanUrl } from "./routescan.ts";

const SOURCE = "Routescan";
const NEW_CONTRACT_SECONDS = 30 * 24 * 60 * 60;
const DAY_SECONDS = 24 * 60 * 60;

function unknown(id: CheckId, detail: string): CheckResult {
  return {
    id,
    level: "unknown",
    title: "No answer from Routescan",
    detail,
    source: SOURCE,
    redFlag: false,
  };
}

function isAddress(value: string): value is Address {
  return /^0x[\da-fA-F]{40}$/.test(value);
}

function positiveValue(value: string): boolean {
  try {
    return BigInt(value) > 0n;
  } catch {
    return false;
  }
}

function asAddress(value: unknown): Address | null {
  return typeof value === "string" && isAddress(value) ? value : null;
}

/**
 * approve and increaseAllowance: the spender.
 * setApprovalForAll: the operator.
 * transfer: the recipient. transferFrom: the `to` argument.
 * Empty data and a positive value: tx.to, a native-coin send.
 * Empty data and a zero value, or a call we cannot read: null.
 */
export function subjectAddress(tx: TxRequest): Address | null {
  if (tx.data === "0x" || tx.data === "0x0") {
    return positiveValue(tx.value) ? asAddress(tx.to) : null;
  }
  try {
    const decoded = decodeFunctionData({ abi: callAbi, data: tx.data });
    if (
      decoded.functionName === "approve" ||
      decoded.functionName === "increaseAllowance" ||
      decoded.functionName === "setApprovalForAll"
    ) {
      return asAddress(decoded.args[0]);
    }
    if (decoded.functionName === "transfer") return asAddress(decoded.args[0]);
    if (decoded.functionName === "transferFrom") return asAddress(decoded.args[1]);
    return asAddress(tx.to);
  } catch {
    return null;
  }
}

async function readJson(net: Net, url: string, signal: AbortSignal): Promise<unknown> {
  const response = await net.get(url, signal);
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  const body: unknown = await response.json();
  if (!isRecord(body) && !Array.isArray(body)) throw new Error("broken body");
  return body;
}

function ageOf(createdAt: number, nowSeconds: number): CheckResult | null {
  if (createdAt > nowSeconds + 60 * 60) return null;
  const seconds = Math.max(0, nowSeconds - createdAt);
  const days = Math.floor(seconds / DAY_SECONDS);
  const title = days < 1 ? "Contract is less than a day old" : `Contract is ${days} day${days === 1 ? "" : "s"} old`;
  if (seconds < NEW_CONTRACT_SECONDS) {
    return {
      id: "contract_age",
      level: "caution",
      title,
      detail: "Scam contracts are often created shortly before they are used.",
      source: SOURCE,
      redFlag: false,
    };
  }
  return {
    id: "contract_age",
    level: "safe",
    title,
    detail: "This contract has been on the chain long enough that age alone is not a warning.",
    source: SOURCE,
    redFlag: false,
  };
}

export async function contractAge(tx: TxRequest, net: Net, nowSeconds: number): Promise<CheckResult> {
  const address = subjectAddress(tx);
  if (!address) return unknown("contract_age", "Routescan has no contract address to read, so this check says nothing about safety.");
  const creationUrl = routescanUrl(tx.chainId, {
    module: "contract",
    action: "getcontractcreation",
    contractaddresses: address,
  });
  if (!creationUrl) return unknown("contract_age", "Routescan does not cover this chain, so this check says nothing about safety.");

  const signal = AbortSignal.timeout(CHECK_TIMEOUT_MS);
  try {
    const created = await readJson(net, creationUrl, signal);
    const txHash = readCreationHash(created);
    if (!txHash) return unknown("contract_age", "Routescan has no creation record for this contract, so this check says nothing about safety.");

    const txUrl = routescanUrl(tx.chainId, { module: "proxy", action: "eth_getTransactionByHash", txhash: txHash });
    if (!txUrl) return unknown("contract_age", "Routescan did not answer, so this check says nothing about safety.");
    const mined = await readJson(net, txUrl, signal);
    const blockNumber = readBlockNumber(mined);
    if (!blockNumber) return unknown("contract_age", "Routescan did not return the creation block, so this check says nothing about safety.");

    const block = routescanUrl(tx.chainId, { module: "proxy", action: "eth_getBlockByNumber", tag: blockNumber, boolean: "false" });
    if (!block) return unknown("contract_age", "Routescan did not answer, so this check says nothing about safety.");
    const header = await readJson(net, block, signal);
    const timestamp = readTimestamp(header);
    if (timestamp === null) return unknown("contract_age", "Routescan did not return the creation time, so this check says nothing about safety.");

    return ageOf(timestamp, nowSeconds) ?? unknown("contract_age", "The creation time from Routescan is not usable, so this check says nothing about safety.");
  } catch {
    return unknown("contract_age", "Routescan did not answer, so this check says nothing about safety.");
  }
}

export async function contractVerified(tx: TxRequest, net: Net): Promise<CheckResult> {
  const address = subjectAddress(tx);
  if (!address) return unknown("contract_verified", "Routescan has no contract address to read, so this check says nothing about safety.");
  const url = routescanUrl(tx.chainId, { module: "contract", action: "getabi", address });
  if (!url) return unknown("contract_verified", "Routescan does not cover this chain, so this check says nothing about safety.");

  try {
    const body = await readJson(net, url, AbortSignal.timeout(CHECK_TIMEOUT_MS));
    const source = readSourceCode(body);
    if (source === "public") {
      return {
        id: "contract_verified",
        level: "safe",
        title: "Code is public",
        detail: "The source code of this contract is published.",
        source: SOURCE,
        redFlag: false,
      };
    }
    if (source === "hidden") {
      return {
        id: "contract_verified",
        level: "caution",
        title: "Code is hidden",
        detail: "The author has not published the source code of this contract.",
        source: SOURCE,
        redFlag: false,
      };
    }
    return unknown("contract_verified", "Routescan's answer could not be read, so this check says nothing about safety.");
  } catch {
    return unknown("contract_verified", "Routescan did not answer, so this check says nothing about safety.");
  }
}
