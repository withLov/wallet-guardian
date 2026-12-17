// Pre-push guard: main changes only through a pull request.
// GitHub cannot protect main in a private repository on the free plan, so this hook does it on each laptop.
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";

/** `lines` is what Git passes on stdin: "<local ref> <local sha> <remote ref> <remote sha>" per pushed ref. */
export function pushProblems(lines) {
  const toMain = lines.some((line) => line.trim().split(/\s+/)[2] === "refs/heads/main");
  return toMain ? ["Pushing to main is not allowed. Push your zone branch and open a pull request instead."] : [];
}

function main() {
  let input = "";
  try {
    input = readFileSync(0, "utf8");
  } catch {
    // No stdin means nothing is pushed.
  }
  const problems = pushProblems(input.split(/\r?\n/).filter(Boolean));
  if (problems.length > 0) {
    console.error(`Push stopped:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
    console.error("  git push -u origin HEAD, then gh pr create --fill --base main");
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main();
