import { expect, test } from "vitest";
import { dangerInvestigation, runningInvestigation } from "../shared/fixtures.ts";
import type { Investigation } from "../shared/types.ts";
import { ApiError } from "./api.ts";
import { POLL_MS, pollUntilSettled } from "./poll.ts";

test("polling waits 500 ms and stops when the investigation settles", async () => {
  const delays: number[] = [];
  let reads = 0;
  const running: Investigation = { ...runningInvestigation, id: "job" };
  const done: Investigation = { ...dangerInvestigation, id: "job" };
  const seen: Investigation[] = [];
  const result = await pollUntilSettled(running, async () => {
    reads += 1;
    return reads < 3 ? { ...running, checks: running.checks.slice(0, 1) } : done;
  }, {
    sleep: async (ms) => {
      delays.push(ms);
    },
    onUpdate: (investigation) => seen.push(investigation),
  });

  expect(POLL_MS).toBe(500);
  expect(delays).toEqual([500, 500, 500]);
  expect(result).toEqual(done);
  expect(seen).toHaveLength(3);
  expect(seen[2]?.status).toBe("done");
});

test("a finished investigation makes no further request", async () => {
  let reads = 0;
  const result = await pollUntilSettled(dangerInvestigation, async () => {
    reads += 1;
    return dangerInvestigation;
  });
  expect(result.status).toBe("done");
  expect(reads).toBe(0);
});

test("a failed investigation stops with no verdict", async () => {
  const failed: Investigation = { ...runningInvestigation, status: "failed", verdict: null };
  const result = await pollUntilSettled(failed, async () => dangerInvestigation);
  expect(result.status).toBe("failed");
  expect(result.verdict).toBeNull();
});

test("a failed read is not replaced with a verdict", async () => {
  const seen: Investigation[] = [];
  await expect(
    pollUntilSettled(runningInvestigation, async () => {
      throw new ApiError("down", 500);
    }, {
      sleep: async () => {},
      onUpdate: (investigation) => seen.push(investigation),
    }),
  ).rejects.toThrow("down");
  expect(seen).toEqual([]);
});

test("an aborted poll stops before the next read", async () => {
  let reads = 0;
  await expect(
    pollUntilSettled(runningInvestigation, async () => {
      reads += 1;
      return runningInvestigation;
    }, { signal: AbortSignal.abort() }),
  ).rejects.toMatchObject({ name: "AbortError" });
  expect(reads).toBe(0);
});
