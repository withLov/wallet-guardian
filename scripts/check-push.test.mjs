import { expect, test } from "vitest";
import { pushProblems } from "./check-push.mjs";

const sha = "a".repeat(40);
const zero = "0".repeat(40);

test("pushing a zone branch passes", () => {
  expect(pushProblems([`refs/heads/dev-web ${sha} refs/heads/dev-web ${zero}`])).toEqual([]);
  expect(pushProblems([])).toEqual([]);
});

test("pushing to main is refused, also from another local branch", () => {
  expect(pushProblems([`refs/heads/main ${sha} refs/heads/main ${zero}`])).toHaveLength(1);
  expect(pushProblems([`refs/heads/dev-web ${sha} refs/heads/main ${sha}`])).toHaveLength(1);
});

test("deleting main is refused", () => {
  expect(pushProblems([`(delete) ${zero} refs/heads/main ${sha}`])).toHaveLength(1);
});

test("a branch whose name only contains main passes", () => {
  expect(pushProblems([`refs/heads/main-fix ${sha} refs/heads/main-fix ${zero}`])).toEqual([]);
});
