import type { TxRequest } from "../shared/types.ts";
import { walletRequest } from "./claim-tx.ts";
import type { EthereumProvider } from "./wallet.ts";

/** Separate from wallet.ts. These two calls ask MetaMask to sign or to read a receipt. This module does not sign. */
const SEND_METHODS = new Set(["eth_sendTransaction", "eth_getTransactionReceipt"]);

const RECEIPT_WAIT_MS = 2_000;
const RECEIPT_TRIES = 30;

export function shouldOpenWallet(onFuji: boolean, targets: unknown): boolean {
  return onFuji && targets != null;
}

function errorCode(error: unknown): number | null {
  if (!error || typeof error !== "object" || !("code" in error)) return null;
  const code = error.code;
  return typeof code === "number" ? code : null;
}

async function call(provider: EthereumProvider, method: string, params?: unknown[]): Promise<unknown> {
  if (!SEND_METHODS.has(method)) throw new Error("This page does not sign");
  return provider.request(params === undefined ? { method } : { method, params });
}

/** Shows the transaction in the wallet. A user rejection returns null. This function does not sign. */
export async function askWalletToSend(provider: EthereumProvider, tx: TxRequest): Promise<string | null> {
  const request = walletRequest(tx);
  try {
    const hash = await call(provider, request.method, request.params);
    if (typeof hash !== "string" || !/^0x[0-9a-fA-F]{64}$/.test(hash)) {
      throw new Error("The wallet did not return a transaction");
    }
    return hash;
  } catch (error) {
    if (errorCode(error) === 4001) return null;
    throw error;
  }
}

/** A mined success is status 0x1 or 1. A failure, a missing receipt, or any other status is not success. */
export function receiptSucceeded(receipt: unknown): boolean {
  if (!receipt || typeof receipt !== "object" || !("status" in receipt)) return false;
  const status = receipt.status;
  if (status === 1) return true;
  return typeof status === "string" && /^0x0*1$/i.test(status);
}

/** Polls for a receipt. Returns false when the receipt is missing, failed, or the wait runs out. */
export async function waitUntilMined(
  provider: EthereumProvider,
  hash: string,
  pause: (ms: number) => Promise<void> = (ms) => new Promise((resolve) => setTimeout(resolve, ms)),
): Promise<boolean> {
  for (let attempt = 0; attempt < RECEIPT_TRIES; attempt += 1) {
    const receipt = await call(provider, "eth_getTransactionReceipt", [hash]);
    if (receipt) return receiptSucceeded(receipt);
    await pause(RECEIPT_WAIT_MS);
  }
  return false;
}
