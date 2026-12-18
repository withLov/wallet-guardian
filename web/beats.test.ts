import { expect, test } from "vitest";
import { dangerInvestigation, runningInvestigation, safeInvestigation } from "../shared/fixtures.ts";
import type { Investigation } from "../shared/types.ts";
import { markFirstRevoked, rehearsalBeat } from "./beats.ts";

const open = { investigation: null, approvalCount: 0, anyRevoked: false };

test("the five beats follow the claim, the check, the answer, the list and the ending", () => {
  expect(rehearsalBeat(open)).toBe(1);
  expect(rehearsalBeat({ ...open, investigation: runningInvestigation })).toBe(2);
  expect(rehearsalBeat({ ...open, investigation: dangerInvestigation })).toBe(3);
  expect(rehearsalBeat({ ...open, investigation: dangerInvestigation, approvalCount: 2 })).toBe(4);
  expect(rehearsalBeat({ ...open, investigation: dangerInvestigation, approvalCount: 2, anyRevoked: true })).toBe(5);
});

test("a finished verdict that is not danger stays on beat 2", () => {
  expect(rehearsalBeat({ ...open, investigation: safeInvestigation, approvalCount: 2 })).toBe(2);
  const failed: Investigation = { ...runningInvestigation, status: "failed", verdict: null };
  expect(rehearsalBeat({ ...open, investigation: failed })).toBe(2);
});

test("a red flag still counts when the verdict says otherwise", () => {
  const verdict = dangerInvestigation.verdict;
  if (!verdict) throw new Error("missing verdict");
  const lied: Investigation = {
    ...dangerInvestigation,
    verdict: { ...verdict, level: "safe", headline: "Safe", nextStep: "ok_to_sign", spoken: "This is safe." },
  };
  expect(rehearsalBeat({ ...open, investigation: lied })).toBe(3);
  expect(rehearsalBeat({ ...open, investigation: lied, approvalCount: 1 })).toBe(4);
});

test("a revoked row is the ending even before a claim", () => {
  expect(rehearsalBeat({ ...open, anyRevoked: true })).toBe(5);
});

test("the sample ending marks only the first approval", () => {
  expect(markFirstRevoked([], {})).toEqual({});
  expect(markFirstRevoked(["a", "b"], { b: "open" })).toEqual({ b: "open", a: "revoked" });
});

test("the beat helper does not ask the wallet to sign", async () => {
  const source = await import("node:fs/promises").then((fs) =>
    fs.readFile(new URL("./beats.ts", import.meta.url), "utf8"),
  );
  expect(source).not.toMatch(/eth_sendTransaction/);
  expect(source).not.toMatch(/seed|mnemonic|private/i);
});
