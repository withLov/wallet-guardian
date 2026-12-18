import { expect, test } from "vitest";
import { dangerInvestigation } from "../shared/fixtures.ts";
import type { Investigation } from "../shared/types.ts";
import { ApiError, type GuardianClient } from "./api.ts";
import { createSampleClient } from "./sample.ts";
import { watchInvestigation } from "./watch.ts";

test("watching the sample publishes each step and ends on the danger verdict", async () => {
  const seen: Investigation[] = [];
  const final = await watchInvestigation(
    createSampleClient(),
    dangerInvestigation.tx,
    (investigation) => seen.push(investigation),
    { sleep: async () => {} },
  );
  expect(seen[0]?.status).toBe("running");
  expect(seen[0]?.verdict).toBeNull();
  expect(final.status).toBe("done");
  expect(final.verdict?.level).toBe("danger");
  expect(final.verdict?.nextStep).toBe("reject");
  expect(seen.at(-1)?.checks.some((check) => check.level === "unknown")).toBe(true);
});

test("a failed start publishes nothing", async () => {
  const client: GuardianClient = {
    async startInvestigation() {
      throw new ApiError("down", 500);
    },
    async getInvestigation() {
      return dangerInvestigation;
    },
    async listApprovals() {
      return [];
    },
  };
  const seen: Investigation[] = [];
  await expect(
    watchInvestigation(client, dangerInvestigation.tx, (investigation) => seen.push(investigation)),
  ).rejects.toThrow("down");
  expect(seen).toEqual([]);
});
