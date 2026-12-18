/** Fuji testnet. 43113 is 0xa869. This page never signs. */
export const FUJI_CHAIN_ID = 43113;
export const FUJI_CHAIN_HEX = "0xa869";

const ALLOWED_METHODS = new Set([
  "eth_accounts",
  "eth_requestAccounts",
  "eth_chainId",
  "wallet_switchEthereumChain",
  "wallet_addEthereumChain",
]);

export interface EthereumProvider {
  request(args: { method: string; params?: unknown[] }): Promise<unknown>;
}

export type WalletPhase =
  | { phase: "missing" }
  | { phase: "disconnected" }
  | { phase: "wrong-network"; account: string; chainId: number }
  | { phase: "fuji"; account: string };

const fujiChain = {
  chainId: FUJI_CHAIN_HEX,
  chainName: "Avalanche Fuji C-Chain",
  nativeCurrency: { name: "Avalanche", symbol: "AVAX", decimals: 18 },
  rpcUrls: ["https://api.avax-test.network/ext/bc/C/rpc"],
};

export function browserProvider(): EthereumProvider | null {
  const host = globalThis as { ethereum?: unknown };
  const eth = host.ethereum;
  if (!eth || typeof eth !== "object" || !("request" in eth) || typeof eth.request !== "function") return null;
  return eth as EthereumProvider;
}

export function parseChainId(value: unknown): number | null {
  if (typeof value === "number" && Number.isInteger(value) && value > 0) return value;
  if (typeof value === "string" && /^0x[0-9a-fA-F]+$/.test(value)) return Number.parseInt(value, 16);
  return null;
}

function firstAccount(value: unknown): string | null {
  if (!Array.isArray(value)) return null;
  const account = value.find((item) => typeof item === "string" && /^0x[0-9a-fA-F]{40}$/.test(item));
  return typeof account === "string" ? account : null;
}

function errorCode(error: unknown): number | null {
  if (!error || typeof error !== "object" || !("code" in error)) return null;
  const code = error.code;
  return typeof code === "number" ? code : null;
}

async function call(provider: EthereumProvider, method: string, params?: unknown[]): Promise<unknown> {
  if (!ALLOWED_METHODS.has(method)) throw new Error("This page does not sign");
  return provider.request(params === undefined ? { method } : { method, params });
}

function phaseFor(account: string | null, chainId: number | null): WalletPhase {
  if (!account) return { phase: "disconnected" };
  if (chainId === FUJI_CHAIN_ID) return { phase: "fuji", account };
  return { phase: "wrong-network", account, chainId: chainId ?? 0 };
}

/** Reads a wallet that is already connected. It does not open a prompt and it does not sign. */
export async function readWallet(provider: EthereumProvider): Promise<WalletPhase> {
  const account = firstAccount(await call(provider, "eth_accounts"));
  if (!account) return { phase: "disconnected" };
  const chainId = parseChainId(await call(provider, "eth_chainId"));
  return phaseFor(account, chainId);
}

/** Asks the wallet to connect. A refusal stays disconnected. Nothing is signed. */
export async function connectWallet(provider: EthereumProvider): Promise<WalletPhase> {
  try {
    const account = firstAccount(await call(provider, "eth_requestAccounts"));
    if (!account) return { phase: "disconnected" };
    const chainId = parseChainId(await call(provider, "eth_chainId"));
    return phaseFor(account, chainId);
  } catch (error) {
    if (errorCode(error) === 4001) return { phase: "disconnected" };
    throw error;
  }
}

/** Switches the wallet to Fuji. If Fuji is missing, it adds that public network. Nothing is signed. */
export async function switchToFuji(provider: EthereumProvider): Promise<WalletPhase> {
  try {
    await call(provider, "wallet_switchEthereumChain", [{ chainId: FUJI_CHAIN_HEX }]);
  } catch (error) {
    if (errorCode(error) !== 4902) throw error;
    await call(provider, "wallet_addEthereumChain", [fujiChain]);
  }
  return readWallet(provider);
}
