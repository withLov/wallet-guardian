// Commit title guard. The commit-msg hook checks one message; CI checks every commit of a pull request.
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

export const MAX_TITLE = 50;

/** The title is the first line that is neither blank nor a Git comment. */
export function titleOf(message) {
  return (
    message
      .split(/\r?\n/)
      .map((line) => line.trim())
      .find((line) => line && !line.startsWith("#")) ?? ""
  );
}

export function titleProblems(title) {
  // Git writes these titles itself; the original commit was already checked.
  if (title.startsWith("Merge ") || title.startsWith('Revert "')) return [];
  if (!title) return ["The commit title is empty."];
  const problems = [];
  if (title.length > MAX_TITLE) {
    problems.push(`"${title}" has ${title.length} characters, the limit is ${MAX_TITLE}.`);
  }
  if (/[^ -~]/.test(title)) {
    problems.push(`"${title}" must be plain English: ASCII letters, digits and punctuation only.`);
  }
  return problems;
}

function main([mode, value]) {
  const titles =
    mode === "--range"
      ? execFileSync("git", ["log", "--format=%s", value], { encoding: "utf8" }).split("\n").filter(Boolean)
      : [titleOf(readFileSync(mode, "utf8"))];

  const problems = titles.flatMap(titleProblems);
  if (problems.length > 0) {
    console.error(`Commit title refused:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
    console.error('Write a short English title, for example "Add approval card". Details go in the body.');
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
