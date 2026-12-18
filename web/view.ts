import type { CheckLevel, Investigation, Verdict } from "../shared/types.ts";

/** A check's own label. Unknown stays its own word, and a single check never says "safe". */
export function checkLabel(level: CheckLevel): string {
  switch (level) {
    case "safe":
      return "No known risks";
    case "caution":
      return "Caution";
    case "danger":
      return "Danger";
    case "unknown":
      return "Unknown";
  }
}

/**
 * The verdict the page may show.
 * A missing, running or failed investigation has none.
 * A red flag forces danger and reject, even if the payload says otherwise.
 */
export function visibleVerdict(investigation: Investigation | null): Verdict | null {
  if (investigation === null || investigation.status !== "done" || investigation.verdict === null) {
    return null;
  }
  const verdict = investigation.verdict;
  const redFlag = investigation.checks.some((check) => check.redFlag);
  const spokenLowersTheFlag = /\bsafe\b/i.test(verdict.spoken) && !/do not sign/i.test(verdict.spoken);
  if (redFlag && (verdict.level !== "danger" || verdict.nextStep !== "reject" || spokenLowersTheFlag)) {
    const flag = investigation.checks.find((check) => check.redFlag);
    return {
      level: "danger",
      headline: "Do not sign",
      whatYouLose: verdict.whatYouLose,
      nextStep: "reject",
      spoken: flag?.detail ?? "Do not sign.",
    };
  }
  return verdict;
}

/** The investigation the panels may render. A red flag replaces a verdict that tried to lower it. */
export function shownInvestigation(investigation: Investigation | null): Investigation | null {
  if (!investigation) return null;
  const verdict = visibleVerdict(investigation);
  if (!verdict || verdict === investigation.verdict) return investigation;
  return { ...investigation, verdict };
}

/** Status line when there is no verdict to show. Null means the verdict headline takes the space. */
export function statusLine(investigation: Investigation | null): string | null {
  if (investigation === null) return "No investigation yet";
  if (investigation.status === "running") return "Checking";
  if (visibleVerdict(investigation)) return null;
  return "No answer";
}
