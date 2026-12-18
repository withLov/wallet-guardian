import { expect, test } from "vitest";
import { dangerInvestigation, runningInvestigation, safeInvestigation } from "../shared/fixtures.ts";
import type { Investigation, Verdict } from "../shared/types.ts";
import { checkLabel, statusLine, visibleVerdict } from "./view.ts";

test("each check level has its own label", () => {
  expect(checkLabel("unknown")).toBe("Unknown");
  expect(checkLabel("caution")).toBe("Caution");
  expect(checkLabel("danger")).toBe("Danger");
  expect(checkLabel("safe")).toBe("No known risks");
  expect(checkLabel("unknown")).not.toBe(checkLabel("safe"));
});

test("a missing or unfinished investigation has no verdict", () => {
  const failed: Investigation = { ...runningInvestigation, status: "failed", verdict: null };
  const doneWithoutVerdict: Investigation = { ...dangerInvestigation, verdict: null };
  expect(visibleVerdict(null)).toBeNull();
  expect(visibleVerdict(runningInvestigation)).toBeNull();
  expect(visibleVerdict(failed)).toBeNull();
  expect(visibleVerdict(doneWithoutVerdict)).toBeNull();
  expect(statusLine(null)).toBe("No investigation yet");
  expect(statusLine(runningInvestigation)).toBe("Checking");
  expect(statusLine(failed)).toBe("No answer");
  expect(statusLine(doneWithoutVerdict)).toBe("No answer");
});

test("a red flag stays danger and reject", () => {
  const lied: Investigation = {
    ...dangerInvestigation,
    verdict: {
      level: "safe",
      headline: "No known risks found",
      whatYouLose: dangerInvestigation.verdict?.whatYouLose ?? "",
      nextStep: "ok_to_sign",
      spoken: "This is safe.",
    },
  };
  const shown = visibleVerdict(lied);
  expect(shown?.level).toBe("danger");
  expect(shown?.nextStep).toBe("reject");
  expect(shown?.headline).toBe("Do not sign");
  expect(shown?.whatYouLose).toBe("All USDT in this wallet");
  expect(shown?.spoken).toBe("This is an unlimited approval. The contract could take every USDT you have now or receive later.");
  expect(shown?.spoken).not.toMatch(/\bsafe\b/i);
});

test("a finished investigation with no red flag keeps its verdict", () => {
  const shown = visibleVerdict(safeInvestigation);
  expect(shown?.headline).toBe("No known risks found");
  expect(shown?.level).toBe("safe");
  expect(statusLine(safeInvestigation)).toBeNull();
});

test("a danger verdict is shown as it arrived", () => {
  const shown = visibleVerdict(dangerInvestigation) as Verdict;
  expect(shown).toEqual(dangerInvestigation.verdict);
  expect(statusLine(dangerInvestigation)).toBeNull();
});
