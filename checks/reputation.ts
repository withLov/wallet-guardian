// GoPlus address reputation. Fuji is not covered. A miss is unknown, never "no scam".
import type { Address, CheckResult, TxRequest } from "../shared/types.ts";
import { subjectAddress } from "./contract-facts.ts";
import { CHECK_TIMEOUT_MS, isRecord, type Net } from "./http.ts";

const SOURCE = "GoPlus";
const FUJI_CHAIN_ID = 43113;

const SCAM_FLAGS = [
  "phishing_activities",
  "stealing_attack",
  "honeypot_related_address",
  "blacklist_doubt",
  "cyber_crime",
  "money_laundering",
  "darkweb_transactions",
] as const;

function unknown(detail: string): CheckResult {
  return {
    id: "address_reputation",
    level: "unknown",
    title: "No answer from GoPlus",
    detail,
    source: SOURCE,
    redFlag: false,
  };
}

function codeIsOk(code: unknown): boolean {
  return code === 1 || code === "1";
}

function recordFor(result: unknown, address: Address): Record<string, unknown> | null {
  if (!isRecord(result)) return null;
  const wanted = address.toLowerCase();
  for (const [key, value] of Object.entries(result)) {
    if (key.toLowerCase() === wanted && isRecord(value)) return value;
  }
  return null;
}

function scamFlags(record: Record<string, unknown>): string[] {
  return SCAM_FLAGS.filter((name) => record[name] === "1");
}

export async function addressReputation(tx: TxRequest, net: Net): Promise<CheckResult> {
  const address = subjectAddress(tx);
  if (!address) {
    return unknown("GoPlus cannot read this call, so this check says nothing about safety.");
  }
  if (tx.chainId === FUJI_CHAIN_ID) {
    return unknown("GoPlus does not cover Fuji, so this check says nothing about safety.");
  }

  const url = `https://api.gopluslabs.io/api/v1/address_security/${address}?chain_id=${tx.chainId}`;
  try {
    const response = await net.get(url, AbortSignal.timeout(CHECK_TIMEOUT_MS));
    if (!response.ok) return unknown("GoPlus did not answer, so this check says nothing about safety.");
    const body: unknown = await response.json();
    if (!isRecord(body) || !codeIsOk(body.code)) {
      return unknown("GoPlus did not answer, so this check says nothing about safety.");
    }
    const record = recordFor(body.result, address);
    if (!record) return unknown("GoPlus has no record for this address, so this check says nothing about safety.");

    const hits = scamFlags(record);
    if (hits.length > 0) {
      return {
        id: "address_reputation",
        level: "danger",
        title: "Known scam record",
        detail: `GoPlus marks this address for ${hits.join(", ")}.`,
        source: SOURCE,
        redFlag: true,
      };
    }
    return {
      id: "address_reputation",
      level: "safe",
      title: "No known scam record",
      detail: "GoPlus returned this address and none of the listed scam flags is set.",
      source: SOURCE,
      redFlag: false,
    };
  } catch {
    return unknown("GoPlus did not answer, so this check says nothing about safety.");
  }
}
