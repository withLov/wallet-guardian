import { expect, test } from "vitest";

test("the dev proxy does not swallow the API module", async () => {
  const source = await import("node:fs/promises").then((fs) =>
    fs.readFile(new URL("./vite.config.ts", import.meta.url), "utf8"),
  );
  expect(source).toMatch(/"\/api\/"/);
  expect(source).not.toMatch(/"\/api":/);
});
