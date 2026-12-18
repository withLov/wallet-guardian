import { describe, expect, it } from "vitest";
import { dangerInvestigation } from "../shared/fixtures.ts";
import type { CheckResult, Verdict } from "../shared/types.ts";
import { enforceVerdict } from "./rules.ts";

const safeVerdict: Verdict = {
  level: "safe",
  headline: "Looks good",
  whatYouLose: "Nothing",
  nextStep: "ok_to_sign",
  spoken: "This is safe to sign.",
};

describe("enforceVerdict", () => {
  it("forces danger and reject when any check raises a red flag", () => {
    const verdict = enforceVerdict(dangerInvestigation.checks, safeVerdict);

    expect(verdict.level).toBe("danger");
    expect(verdict.nextStep).toBe("reject");
    expect(verdict.headline).toBe("Do not sign");
  });

  it("does not let a safe model answer clear a red flag", () => {
    const redFlag: CheckResult = {
      ...dangerInvestigation.checks[0]!,
      redFlag: true,
    };

    expect(enforceVerdict([redFlag], safeVerdict)).toMatchObject({
      level: "danger",
      nextStep: "reject",
    });
  });

  it("treats unknown results as caution rather than safe", () => {
    const unknown: CheckResult = {
      ...dangerInvestigation.checks[3]!,
      level: "unknown",
      redFlag: false,
    };

    expect(enforceVerdict([unknown]).level).toBe("caution");
  });

  it("allows the model to raise risk but never lower check risk", () => {
    const caution: CheckResult = {
      ...dangerInvestigation.checks[1]!,
      level: "caution",
      redFlag: false,
    };

    expect(enforceVerdict([caution], safeVerdict)).toMatchObject({
      level: "caution",
      nextStep: "double_check",
    });
  });
});
