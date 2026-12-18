import { expect, test } from "vitest";
import { dangerInvestigation } from "../shared/fixtures.ts";
import { ApiError } from "./api.ts";
import type { FetchLike } from "./api.ts";
import { resolveClient } from "./client.ts";

function fetchThat(status: number, body: unknown): FetchLike {
  return async () => new Response(JSON.stringify(body), { status, headers: { "content-type": "application/json" } });
}

test("sample mode never calls the network", async () => {
  let calls = 0;
  const { sample, client } = await resolveClient({
    api: "sample",
    fetchImpl: async () => {
      calls += 1;
      return new Response("{}", { status: 200 });
    },
  });
  const rows = await client.listApprovals(dangerInvestigation.tx.chainId, dangerInvestigation.tx.from);
  expect(sample).toBe(true);
  expect(calls).toBe(0);
  expect(rows.length).toBeGreaterThan(0);
});

test("live mode uses the server without a probe", async () => {
  const urls: string[] = [];
  const { sample, client } = await resolveClient({
    api: "live",
    fetchImpl: async (url) => {
      urls.push(url);
      return new Response(JSON.stringify({ error: "Investigation not found." }), { status: 404 });
    },
  });
  expect(sample).toBe(false);
  expect(urls).toEqual([]);
  await expect(client.getInvestigation("missing")).rejects.toBeInstanceOf(ApiError);
  expect(urls).toEqual(["/api/investigations/missing"]);
});

test("an answering server is used, including a 404 and a 500", async () => {
  const missing = await resolveClient({ fetchImpl: fetchThat(404, { error: "No investigation has been started." }) });
  const broken = await resolveClient({ fetchImpl: fetchThat(500, { error: "down" }) });
  expect(missing.sample).toBe(false);
  expect(broken.sample).toBe(false);
});

test("a server that cannot be reached keeps the fixture", async () => {
  const { sample, client } = await resolveClient({
    fetchImpl: async () => {
      throw new TypeError("Failed to fetch");
    },
  });
  expect(sample).toBe(true);
  const started = await client.startInvestigation(dangerInvestigation.tx);
  expect(started.status).toBe("running");
  expect(started.verdict).toBeNull();
  expect(started.checks.some((check) => check.redFlag)).toBe(true);
});
