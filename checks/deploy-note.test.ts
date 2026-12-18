import { expect, test } from "vitest";
import { readDeployNote } from "./deploy-note.ts";

const demoWallet = "0x49c128CeE739A11d5649C3C3cA5d1aeBB5a1488a";
const token = "0xabcdeabcdeabcdeabcdeabcdeabcdeabcdeabcde";
const airdropSpender = "0x1234512345123451234512345123451234512345";
const oldSpender = "0x9876598765987659876598765987659876598765";

function note(overrides: Partial<Record<"chainId" | "token" | "airdropSpender" | "oldSpender" | "demoWallet", string>> = {}): string {
  const row = { chainId: "43113", token, airdropSpender, oldSpender, demoWallet, ...overrides };
  return [
    `chainId: ${row.chainId}`,
    `token: ${row.token}`,
    `airdropSpender: ${row.airdropSpender}`,
    `oldSpender: ${row.oldSpender}`,
    `demoWallet: ${row.demoWallet}`,
  ].join("\n");
}

test("five real lines become a deploy note", () => {
  expect(readDeployNote(`${note()}\n`)).toEqual({
    chainId: 43113,
    token,
    airdropSpender,
    oldSpender,
    demoWallet,
  });
});

test("a wrong chain, a wrong wallet, a copy, a repeated address, or an extra line is null", () => {
  expect(readDeployNote(note({ chainId: "43114" }))).toBeNull();
  expect(readDeployNote(note({ demoWallet: "0x49c128cee739a11d5649c3c3ca5d1aebb5a1488a" }))).toBeNull();
  expect(readDeployNote(note({ token: demoWallet }))).toBeNull();
  expect(readDeployNote(note({ airdropSpender: oldSpender }))).toBeNull();
  expect(readDeployNote(note({ token: "0x1111111111111111111111111111111111111111" }))).toBeNull();
  expect(readDeployNote(`${note()}\nextra: 1`)).toBeNull();
  expect(readDeployNote(note().split("\n").slice(0, 4).join("\n"))).toBeNull();
});
