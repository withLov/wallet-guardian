import type { CheckResult, RiskLevel, Verdict } from "../shared/types.ts";

const rank: Record<RiskLevel, number> = { safe: 0, caution: 1, danger: 2 };
const usdtSpoken = "Do not sign. You would give this site access to all your USDT. Press Reject.";
const collectionSpoken = "Do not sign. You would give this site access to the whole collection. Press Reject.";

/** The demo phrase for a decode red flag. An unlimited approval wins over any other flag. */
function redFlagWords(checks: CheckResult[], first: CheckResult): { whatYouLose: string; spoken: string } {
  const decoded = checks.filter((check) => check.redFlag && check.id === "decode_tx");
  const unlimited = decoded.find((check) =>
    check.detail.includes("unlimited approval") || check.detail.includes("largest possible amount"));
  if (unlimited) return { whatYouLose: "All USDT in this wallet", spoken: usdtSpoken };
  const collection = decoded.find((check) => check.title === "Full access to this whole collection");
  if (collection) return { whatYouLose: collection.title, spoken: collectionSpoken };
  return { whatYouLose: first.title, spoken: `Do not sign. ${first.detail} Press Reject.` };
}

/** Build a conservative verdict from checks, then let a model raise the risk only. */
export function enforceVerdict(checks: CheckResult[], proposed?: Verdict | null): Verdict {
  const redFlag = checks.find((check) => check.redFlag);
  const strongestCheck = checks.reduce<RiskLevel>((strongest, check) => {
    const level: RiskLevel = check.level === "unknown" ? "caution" : check.level;
    return rank[level] > rank[strongest] ? level : strongest;
  }, "safe");

  if (redFlag) {
    return {
      level: "danger",
      headline: "Do not sign",
      nextStep: "reject",
      ...redFlagWords(checks, redFlag),
    };
  }

  const level = proposed && rank[proposed.level] > rank[strongestCheck]
    ? proposed.level
    : strongestCheck;

  if (level === "danger") {
    return proposed?.level === "danger"
      ? { ...proposed, level, nextStep: "reject" }
      : {
          level,
          headline: "Do not sign",
          whatYouLose: "The transaction has a serious risk",
          nextStep: "reject",
          spoken: "Do not sign. This transaction has a serious risk. Press Reject.",
        };
  }

  if (level === "caution") {
    if (proposed && rank[proposed.level] >= rank[level]) {
      return { ...proposed, level: "caution", nextStep: "double_check" };
    }
    const concern = checks.find((check) => check.level === "caution" || check.level === "unknown");
    return {
      level: "caution",
      headline: "Some checks need your attention",
      whatYouLose: concern?.title ?? "One or more checks could not confirm safety",
      nextStep: "double_check",
      spoken: "I could not confirm that this is safe. Check the details before signing.",
    };
  }

  if (proposed && proposed.level === "safe") return proposed;
  return {
    level: "safe",
    headline: "No known risks found",
    whatYouLose: "The transaction may still have risks that these checks do not detect",
    nextStep: "double_check",
    spoken: "I found no known risks in these checks. Review the transaction before you sign.",
  };
}
