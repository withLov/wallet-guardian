import { expect, test } from "vitest";
import { readAvaxBalance } from "./avax-balance.ts";
import type { HttpPost, HttpResponse } from "./http.ts";

const wallet = "0x49c128CeE739A11d5649C3C3cA5d1aeBB5a1488a";

function json(body: unknown, ok = true): HttpResponse {
  return { ok, status: ok ? 200 : 500, json: async () => body };
}

test("one balance call returns wei", async () => {
  let calls = 0;
  const post: HttpPost = async (url, body) => {
    calls += 1;
    expect(url).toBe("https://api.avax-test.network/ext/bc/C/rpc");
    expect(body).toMatchObject({ method: "eth_getBalance", params: [wallet, "latest"] });
    return json({ jsonrpc: "2.0", id: 1, result: "0x15" });
  };
  expect(await readAvaxBalance(wallet, post)).toBe(21n);
  expect(calls).toBe(1);
});

test("a bad body, an HTTP error, an empty result, or a throw is null", async () => {
  expect(await readAvaxBalance(wallet, async () => json({ result: "nope" }))).toBeNull();
  expect(await readAvaxBalance(wallet, async () => json({ result: "" }))).toBeNull();
  expect(await readAvaxBalance(wallet, async () => json({}, false))).toBeNull();
  expect(await readAvaxBalance(wallet, async () => {
    throw new Error("down");
  })).toBeNull();
  const broken: HttpPost = async () => ({
    ok: true,
    status: 200,
    json: async () => {
      throw new Error("broken");
    },
  });
  expect(await readAvaxBalance(wallet, broken)).toBeNull();
});
