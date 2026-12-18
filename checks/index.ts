import type { CheckId, CheckResult, ListApprovals, RunCheck } from "../shared/types.ts";
import { readApprovals, rowsOf } from "./approvals.ts";
import { contractAge, contractVerified } from "./contract-facts.ts";
import { decodeTx } from "./decode-tx.ts";
import { liveNet, type Net } from "./http.ts";

function notConnected(id: CheckId, source: string): CheckResult {
  return {
    id,
    level: "unknown",
    title: "No answer from this check",
    detail: "This check is not connected yet, so it says nothing about safety.",
    source,
    redFlag: false,
  };
}

function failed(id: CheckId): CheckResult {
  return {
    id,
    level: "unknown",
    title: "No answer from this check",
    detail: "The check failed, so it says nothing about safety.",
    source: "checks",
    redFlag: false,
  };
}

export function createRunCheck(net: Net, nowSeconds = Date.now() / 1000): RunCheck {
  return async (id, tx) => {
    try {
      if (id === "decode_tx") return decodeTx(tx);
      if (id === "contract_age") return await contractAge(tx, net, nowSeconds);
      if (id === "contract_verified") return await contractVerified(tx, net);
      if (id === "address_reputation") return notConnected(id, "GoPlus");
      return notConnected(id, "Olostep");
    } catch {
      return failed(id);
    }
  };
}

export const runCheck: RunCheck = (id, tx) => createRunCheck(liveNet())(id, tx);

export function createListApprovals(net: Net): ListApprovals {
  return async (chainId, owner) => rowsOf(chainId, await readApprovals(chainId, owner, net));
}

export const listApprovals: ListApprovals = (chainId, owner) => createListApprovals(liveNet())(chainId, owner);
