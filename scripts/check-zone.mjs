// Pre-commit guard: keeps each branch inside its own folder and keeps secrets out of Git.
// CI runs it on a whole pull request: node scripts/check-zone.mjs --pr origin/main dev-web
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { pathToFileURL } from "node:url";

/** Branch name -> folders it may change. null means any folder. */
export const ZONES = {
  "dev-checks": ["checks/"],
  "dev-agent": ["agent/"],
  "dev-web": ["web/"],
  "dev-call": ["call/"],
  "dev-shared": null,
};

export function zoneProblems(branch, files) {
  if (!Object.hasOwn(ZONES, branch)) {
    return [`Branch "${branch}" is not a work branch. Switch to one of: ${Object.keys(ZONES).join(", ")}.`];
  }
  const allowed = ZONES[branch];
  if (!allowed) return [];
  return files
    .filter((f) => !allowed.some((dir) => f.startsWith(dir)))
    .map((f) => `${f} is outside ${allowed.join(", ")}. Ask its owner, or the integration owner for shared files.`);
}

const SECRET_PATTERNS = [
  /\bxai-[A-Za-z0-9]{20,}/,
  /\bsk-[A-Za-z0-9_-]{20,}/,
  /\bgh[pousr]_[A-Za-z0-9]{20,}/,
  /(?:API_KEY|PRIVATE_KEY|SECRET|MNEMONIC)\s*[=:]\s*["']?[A-Za-z0-9_-]{16,}/i,
];

export function secretProblems(files, addedLines) {
  const problems = files
    .filter((f) => /(^|\/)\.env(\.|$)/.test(f) && !f.endsWith(".env.example"))
    .map((f) => `${f} holds secrets and must not be committed.`);
  // The line itself is not printed, so the key does not end up in a log or a chat.
  if (addedLines.some((line) => SECRET_PATTERNS.some((p) => p.test(line)))) {
    problems.push("A staged line looks like an API key or a private key. Move it to .env.");
  }
  return problems;
}

function git(...args) {
  return execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
}

function succeeds(...args) {
  try {
    execFileSync("git", args, { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

/** Changed files and added lines for a `git diff` range: `--cached` when committing, `base...HEAD` on a pull request. */
function changes(range) {
  const files = git("diff", ...range, "--name-only", "-z").split("\0").filter(Boolean);
  const added = git("diff", ...range, "--unified=0", "--no-color", "--", ".", ":(exclude)package-lock.json")
    .split("\n")
    .filter((l) => l.startsWith("+") && !l.startsWith("+++"));
  return { files, added };
}

function main([mode, base, branch]) {
  let problems;
  if (mode === "--pr") {
    // CI: the same rules for the whole pull request, so a skipped or missing hook is still caught.
    const { files, added } = changes([`${base}...HEAD`]);
    problems = [...secretProblems(files, added), ...zoneProblems(branch, files)];
  } else {
    const { files, added } = changes(["--cached"]);
    const firstCommit = !succeeds("rev-parse", "--verify", "HEAD");
    // Merging main brings in other folders, which is fine.
    const merging = existsSync(git("rev-parse", "--git-path", "MERGE_HEAD").trim());
    problems = secretProblems(files, added);
    if (!firstCommit && !merging) problems.push(...zoneProblems(git("branch", "--show-current").trim(), files));
  }

  if (problems.length > 0) {
    console.error(`${mode === "--pr" ? "Pull request refused" : "Commit stopped"}:\n${problems.map((p) => `  - ${p}`).join("\n")}`);
    process.exit(1);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) main(process.argv.slice(2));
