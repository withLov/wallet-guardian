import { expect, test } from "vitest";
import { dangerInvestigation, runningInvestigation, safeInvestigation } from "./fixtures.ts";
import type { Investigation } from "./types.ts";

// The rules every Investigation must follow. Reuse this shape of test for real agent output.
const samples: Investigation[] = [dangerInvestigation, safeInvestigation, runningInvestigation];

test.each(samples)("$id has a verdict exactly when it is done", (inv) => {
  expect(inv.verdict !== null).toBe(inv.status === "done");
});

test.each(samples)("$id: a red flag always means danger", (inv) => {
  if (inv.verdict && inv.checks.some((c) => c.redFlag)) {
    expect(inv.verdict.level).toBe("danger");
    expect(inv.verdict.nextStep).toBe("reject");
  }
});

test.each(samples)("$id: an unknown check never raises a red flag", (inv) => {
  for (const c of inv.checks) if (c.level === "unknown") expect(c.redFlag).toBe(false);
});

test("the sample unlimited approval is well-formed call data", () => {
  expect(dangerInvestigation.tx.data).toMatch(/^0x095ea7b3[0-9a-f]{128}$/);
  expect(safeInvestigation.tx.data).toMatch(/^0x095ea7b3[0-9a-f]{128}$/);
});
