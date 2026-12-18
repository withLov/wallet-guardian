// A pasted deploy note. This does not write checks/demo-contracts.ts.
import type { Address } from "../shared/types.ts";

const KEYS = ["chainId", "token", "airdropSpender", "oldSpender", "demoWallet"] as const;
const DEMO_WALLET = "0x49c128CeE739A11d5649C3C3cA5d1aeBB5a1488a";
const ADDRESS = /^0x[\da-fA-F]{40}$/;

export interface DeployNote {
  chainId: 43113;
  token: Address;
  airdropSpender: Address;
  oldSpender: Address;
  demoWallet: Address;
}

function repeated(address: string): boolean {
  const hex = address.slice(2).toLowerCase();
  return hex.length === 40 && hex.split("").every((character) => character === hex[0]);
}

/** Five labeled lines, or null. Same, repeated, or sample addresses are null. */
export function readDeployNote(text: string): DeployNote | null {
  const lines = text.replace(/\r\n/g, "\n").replace(/\n$/, "").split("\n");
  if (lines.length !== 5) return null;
  const values: Partial<Record<(typeof KEYS)[number], string>> = {};
  for (let index = 0; index < KEYS.length; index += 1) {
    const key = KEYS[index];
    const line = lines[index];
    if (!key || line === undefined) return null;
    const match = /^([A-Za-z]+)\s*[:=]?\s*(\S+)$/.exec(line.trim());
    if (!match || match[1] !== key) return null;
    values[key] = match[2];
  }
  if (values.chainId !== "43113") return null;
  const token = values.token ?? "";
  const airdropSpender = values.airdropSpender ?? "";
  const oldSpender = values.oldSpender ?? "";
  const demoWallet = values.demoWallet ?? "";
  if (demoWallet !== DEMO_WALLET) return null;
  if (![token, airdropSpender, oldSpender, demoWallet].every((address) => ADDRESS.test(address))) return null;
  if ([token, airdropSpender, oldSpender, demoWallet].some(repeated)) return null;
  const lower = [token, airdropSpender, oldSpender, demoWallet].map((address) => address.toLowerCase());
  if (new Set(lower).size !== 4) return null;
  return {
    chainId: 43113,
    token: token as Address,
    airdropSpender: airdropSpender as Address,
    oldSpender: oldSpender as Address,
    demoWallet: demoWallet as Address,
  };
}
