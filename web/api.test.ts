import { expect, test } from "vitest";
import { dangerInvestigation, sampleApprovals } from "../shared/fixtures.ts";
import { ApiError, createHttpClient } from "./api.ts";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "content-type": "application/json" },
  });
}

test("the client posts a transaction and reads the investigation", async () => {
  const seen: Array<{ url: string; method: string; body: string | null }> = [];
  const client = createHttpClient(async (url, init) => {
    seen.push({ url, method: init?.method ?? "GET", body: typeof init?.body === "string" ? init.body : null });
    return jsonResponse(dangerInvestigation);
  });

  const started = await client.startInvestigation(dangerInvestigation.tx);
  expect(started).toEqual(dangerInvestigation);
  expect(seen[0]).toMatchObject({ url: "/api/investigations", method: "POST" });
  expect(JSON.parse(seen[0]?.body ?? "")).toEqual(dangerInvestigation.tx);

  const again = await client.getInvestigation(dangerInvestigation.id);
  expect(again.id).toBe("sample-danger");
  expect(seen[1]?.url).toBe("/api/investigations/sample-danger");
});

test("approvals use the chain and the owner", async () => {
  let url = "";
  const client = createHttpClient(async (input) => {
    url = input;
    return jsonResponse(sampleApprovals);
  });
  const rows = await client.listApprovals(43113, dangerInvestigation.tx.from);
  expect(rows).toEqual(sampleApprovals);
  expect(url).toBe(
    `/api/approvals?chainId=43113&owner=${encodeURIComponent(dangerInvestigation.tx.from)}`,
  );
});

test("an error body stays an error", async () => {
  const client = createHttpClient(async () => jsonResponse({ error: "down" }, 500));
  await expect(client.getInvestigation("sample-danger")).rejects.toMatchObject({
    name: "ApiError",
    message: "down",
    status: 500,
  });
});

test("a body that is not an investigation is refused", async () => {
  const client = createHttpClient(async () => jsonResponse({ status: "done", verdict: { level: "safe" } }));
  await expect(client.startInvestigation(dangerInvestigation.tx)).rejects.toBeInstanceOf(ApiError);
});

test("an approval payload that is not a list is refused", async () => {
  const client = createHttpClient(async () => jsonResponse({ level: "safe" }));
  await expect(client.listApprovals(43113, dangerInvestigation.tx.from)).rejects.toBeInstanceOf(ApiError);
});
