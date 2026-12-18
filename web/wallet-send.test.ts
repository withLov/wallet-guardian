import { expect, test } from "vitest";
import { dangerInvestigation } from "../shared/fixtures.ts";
import type { EthereumProvider } from "./wallet.ts";
import { askWalletToSend, receiptSucceeded, shouldOpenWallet, waitUntilMined } from "./wallet-send.ts";

const targets = { chainId: 43113 };

function provider(handlers: Record<string, (params?: unknown[]) => unknown>): {
  provider: EthereumProvider;
  methods: string[];
} {
  const methods: string[] = [];
  return {
    methods,
    provider: {
      async request({ method, params }) {
        methods.push(method);
        const handler = handlers[method];
        if (!handler) throw new Error(`unexpected ${method}`);
        return handler(params);
      },
    },
  };
}

test("the wallet opens only on Fuji when the contracts exist", () => {
  expect(shouldOpenWallet(false, null)).toBe(false);
  expect(shouldOpenWallet(true, null)).toBe(false);
  expect(shouldOpenWallet(false, targets)).toBe(false);
  expect(shouldOpenWallet(true, targets)).toBe(true);
});

test("a rejected wallet request returns null and does not mark success", async () => {
  const wallet = provider({
    eth_sendTransaction: () => {
      const error = new Error("rejected") as Error & { code: number };
      error.code = 4001;
      throw error;
    },
  });
  expect(await askWalletToSend(wallet.provider, dangerInvestigation.tx)).toBeNull();
  expect(wallet.methods).toEqual(["eth_sendTransaction"]);
});

test("a mined success is status 0x1 or 1, and a failure is not", () => {
  expect(receiptSucceeded({ status: "0x1" })).toBe(true);
  expect(receiptSucceeded({ status: 1 })).toBe(true);
  expect(receiptSucceeded({ status: "0x0" })).toBe(false);
  expect(receiptSucceeded({ status: 0 })).toBe(false);
  expect(receiptSucceeded(null)).toBe(false);
  expect(receiptSucceeded({})).toBe(false);
});

test("waiting stops on the first receipt and does not treat a revert as done", async () => {
  const good = provider({ eth_getTransactionReceipt: () => ({ status: "0x1" }) });
  expect(await waitUntilMined(good.provider, "0x" + "ab".repeat(32), async () => {})).toBe(true);
  const bad = provider({ eth_getTransactionReceipt: () => ({ status: "0x0" }) });
  expect(await waitUntilMined(bad.provider, "0x" + "cd".repeat(32), async () => {})).toBe(false);
});

test("the send module asks the wallet to send and never asks for a secret", async () => {
  const source = await import("node:fs/promises").then((fs) =>
    fs.readFile(new URL("./wallet-send.ts", import.meta.url), "utf8"),
  );
  expect(source).toMatch(/eth_sendTransaction/);
  expect(source).toMatch(/eth_getTransactionReceipt/);
  expect(source).not.toMatch(/personal_sign|eth_signTypedData|wallet_requestPermissions/);
  expect(source).not.toMatch(/seed|mnemonic|privateKey|private key/i);
});
