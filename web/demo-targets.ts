import type { Address } from "../shared/types.ts";
import type { DemoTargets } from "./claim-tx.ts";

const ADDRESS = /^0x[0-9a-fA-F]{40}$/;

function isAddress(value: unknown): value is Address {
  return typeof value === "string" && ADDRESS.test(value);
}

/** Reads the public object Zhenya exports from checks/demo-contracts.ts. A bad file is treated as missing. */
export function readDemoTargets(value: unknown): DemoTargets | null {
  if (!value || typeof value !== "object") return null;
  const row = value as Record<string, unknown>;
  if (row.chainId !== 43113) return null;
  if (!isAddress(row.token) || !isAddress(row.airdropSpender) || !isAddress(row.oldSpender)) return null;
  return {
    chainId: 43113,
    token: row.token,
    airdropSpender: row.airdropSpender,
    oldSpender: row.oldSpender,
  };
}

/**
 * Loads the deployed demo addresses when checks/demo-contracts.ts exists.
 * A missing file compiles as an empty glob and returns null, so the page keeps the sample.
 */
export async function loadDemoTargets(): Promise<DemoTargets | null> {
  const modules = import.meta.glob("../checks/demo-contracts.ts");
  const load = Object.values(modules)[0];
  if (!load) return null;
  try {
    const mod = (await load()) as { demoContracts?: unknown };
    return readDemoTargets(mod.demoContracts);
  } catch {
    return null;
  }
}

/** Spender this page may hand to the wallet. A sample or unknown spender returns null. */
export function deployedSpender(
  approval: { token: string; spender: string },
  targets: DemoTargets | null,
): Address | null {
  if (!targets) return null;
  if (approval.token.toLowerCase() !== targets.token.toLowerCase()) return null;
  if (approval.spender.toLowerCase() === targets.oldSpender.toLowerCase()) return targets.oldSpender;
  if (approval.spender.toLowerCase() === targets.airdropSpender.toLowerCase()) return targets.airdropSpender;
  return null;
}
