import { expect, test } from "vitest";
import {
  connectWallet,
  FUJI_CHAIN_ID,
  parseChainId,
  readWallet,
  switchToFuji,
  type EthereumProvider,
} from "./wallet.ts";

const account = "0x1111111111111111111111111111111111111111";

function provider(handlers: Record<string, (params?: unknown[]) => unknown | Promise<unknown>>): {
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

test("Fuji chain id is 43113", () => {
  expect(parseChainId("0xa869")).toBe(FUJI_CHAIN_ID);
  expect(parseChainId("0x1")).toBe(1);
  expect(parseChainId("nope")).toBeNull();
});

test("an already connected Fuji wallet is shown in full", async () => {
  const wallet = provider({
    eth_accounts: () => [account],
    eth_chainId: () => "0xa869",
  });
  expect(await readWallet(wallet.provider)).toEqual({ phase: "fuji", account });
  expect(wallet.methods).toEqual(["eth_accounts", "eth_chainId"]);
});

test("another network asks for Fuji and does not sign", async () => {
  const wallet = provider({
    eth_requestAccounts: () => [account],
    eth_chainId: () => "0x1",
  });
  expect(await connectWallet(wallet.provider)).toEqual({ phase: "wrong-network", account, chainId: 1 });
  expect(wallet.methods).not.toContain("eth_sendTransaction");
  expect(JSON.stringify(wallet.methods)).not.toMatch(/seed|private|mnemonic/i);
});

test("a closed wallet stays disconnected", async () => {
  const wallet = provider({
    eth_requestAccounts: () => {
      const error = new Error("rejected") as Error & { code: number };
      error.code = 4001;
      throw error;
    },
  });
  expect(await connectWallet(wallet.provider)).toEqual({ phase: "disconnected" });
});

test("a missing Fuji network is added from public settings", async () => {
  let chain = "0x1";
  const wallet = provider({
    wallet_switchEthereumChain: () => {
      const error = new Error("missing chain") as Error & { code: number };
      error.code = 4902;
      throw error;
    },
    wallet_addEthereumChain: (params) => {
      const added = params?.[0] as { chainId?: string };
      expect(added.chainId).toBe("0xa869");
      chain = "0xa869";
      return null;
    },
    eth_accounts: () => [account],
    eth_chainId: () => chain,
  });
  expect(await switchToFuji(wallet.provider)).toEqual({ phase: "fuji", account });
  expect(wallet.methods).toEqual([
    "wallet_switchEthereumChain",
    "wallet_addEthereumChain",
    "eth_accounts",
    "eth_chainId",
  ]);
});

test("the wallet module never asks for a signature or a secret", async () => {
  const source = await import("node:fs/promises").then((fs) =>
    fs.readFile(new URL("./wallet.ts", import.meta.url), "utf8"),
  );
  expect(source).not.toMatch(/eth_sendTransaction|personal_sign|eth_signTypedData|wallet_requestPermissions/);
  expect(source).not.toMatch(/seed|mnemonic|privateKey|private key/i);
});
