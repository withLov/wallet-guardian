import { expect, test } from "vitest";
import { liveNet } from "./http.ts";

test("the live client does not call fetch from a test", async () => {
  const original = globalThis.fetch;
  let called = false;
  globalThis.fetch = async () => {
    called = true;
    throw new Error("network");
  };
  try {
    const net = liveNet();
    const signal = AbortSignal.timeout(1_000);
    const got = await net.get("https://example.test/get", signal);
    const posted = await net.post!("https://example.test/post", { task: "data" }, signal, {
      Authorization: "Bearer test-key",
    });
    expect(got.ok).toBe(false);
    expect(posted.ok).toBe(false);
    expect(called).toBe(false);
  } finally {
    globalThis.fetch = original;
  }
});
