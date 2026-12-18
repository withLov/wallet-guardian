import { expect, test } from "vitest";
import type { Address } from "../shared/types.ts";
import { loadDemoTargets, readDemoTargets } from "./demo-targets.ts";

const token = "0x2222222222222222222222222222222222222222" as Address;
const airdrop = "0x3333333333333333333333333333333333333333" as Address;
const oldSpender = "0x5555555555555555555555555555555555555555" as Address;

test("a demo contract file is read only when the chain and the addresses are real", () => {
  expect(readDemoTargets(null)).toBeNull();
  expect(readDemoTargets({ chainId: 1, token, airdropSpender: airdrop, oldSpender })).toBeNull();
  expect(readDemoTargets({ chainId: 43113, token: "not-an-address", airdropSpender: airdrop, oldSpender })).toBeNull();
  expect(
    readDemoTargets({
      chainId: 43113,
      token,
      airdropSpender: airdrop,
      oldSpender,
      demoWallet: "0x49c128CeE739A11d5649C3C3cA5d1aeBB5a1488a",
    }),
  ).toEqual({ chainId: 43113, token, airdropSpender: airdrop, oldSpender });
});

test("the page loads no targets until checks/demo-contracts.ts exists", async () => {
  expect(await loadDemoTargets()).toBeNull();
});
