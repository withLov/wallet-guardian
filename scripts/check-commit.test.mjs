import { expect, test } from "vitest";
import { MAX_TITLE, titleOf, titleProblems } from "./check-commit.mjs";

test("a short English title passes", () => {
  expect(titleProblems("Add approval card")).toEqual([]);
  expect(titleProblems("x".repeat(MAX_TITLE))).toEqual([]);
});

test("a title over the limit is refused", () => {
  expect(titleProblems("x".repeat(MAX_TITLE + 1))).toHaveLength(1);
});

test("non-English letters and typographic signs are refused", () => {
  expect(titleProblems("Добавить карточку")).toHaveLength(1);
  expect(titleProblems("Fix card — colours")).toHaveLength(1);
  expect(titleProblems("Ship it \u{1F680}")).toHaveLength(1);
});

test("an empty title is refused", () => {
  expect(titleProblems("")).toHaveLength(1);
});

test("titles that Git writes itself pass", () => {
  expect(titleProblems("Merge remote-tracking branch 'origin/main' into dev-web")).toEqual([]);
  expect(titleProblems(`Revert "${"x".repeat(MAX_TITLE)}"`)).toEqual([]);
});

test("the title is the first line that is not blank or a comment", () => {
  expect(titleOf("\r\n# Please enter the commit message\r\nAdd approval card\r\n\r\nBody text\r\n")).toBe(
    "Add approval card",
  );
  expect(titleOf("# only comments\n\n")).toBe("");
});
