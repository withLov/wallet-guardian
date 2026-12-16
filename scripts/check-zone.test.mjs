import { expect, test } from "vitest";
import { secretProblems, zoneProblems } from "./check-zone.mjs";

test("a branch may change its own folder", () => {
  expect(zoneProblems("dev-web", ["web/App.tsx", "web/ui/Card.tsx"])).toEqual([]);
});

test("a branch may not change another folder or the shared files", () => {
  expect(zoneProblems("dev-web", ["web/App.tsx", "agent/server.ts", "shared/types.ts", "package.json"])).toHaveLength(3);
});

test("a folder with a similar name does not count as the own folder", () => {
  expect(zoneProblems("dev-web", ["website/index.html"])).toHaveLength(1);
});

test("main and unknown branches are refused", () => {
  expect(zoneProblems("main", ["web/App.tsx"])).toHaveLength(1);
  expect(zoneProblems("my-branch", [])).toHaveLength(1);
});

test("dev-shared may change anything", () => {
  expect(zoneProblems("dev-shared", ["shared/types.ts", "package.json", "web/App.tsx"])).toEqual([]);
});

test(".env files are refused, .env.example is fine", () => {
  expect(secretProblems([".env", "web/.env.local", ".env.example"], [])).toHaveLength(2);
});

test("added lines that look like keys are refused", () => {
  const fakeKey = ["xai", "a".repeat(40)].join("-");
  expect(secretProblems([], [`+const key = "${fakeKey}";`])).toHaveLength(1);
  expect(secretProblems([], [`+OLOSTEP_API${"_"}KEY=${"b".repeat(24)}`])).toHaveLength(1);
  expect(secretProblems([], ["+XAI_API_KEY=", "+const apiKey = process.env.XAI_API_KEY;"])).toEqual([]);
});
