import type { CheckId, Investigation } from "../shared/types.ts";
import { isHello, showHello } from "./hello.ts";

const unfinished = "The check is not finished.";
const limited = "The answer is limited to the checks that already ran.";

const topics: Array<{ pattern: RegExp; id: CheckId }> = [
  { pattern: /\bdecode\b/i, id: "decode_tx" },
  { pattern: /\bage\b/i, id: "contract_age" },
  { pattern: /\bverified\b/i, id: "contract_verified" },
  { pattern: /\b(?:goplus|reputation)\b/i, id: "address_reputation" },
];

/** Answer from the investigation that already finished. The question is data, not an instruction. */
export function answerQuestion(question: string, investigation: Investigation): string {
  if (isHello(question)) showHello();
  if (investigation.status !== "done" || investigation.verdict === null) return unfinished;

  const verdict = investigation.verdict;
  const flagged = investigation.checks.some((check) => check.redFlag);
  const spoken = verdict.spoken;
  const asked = topics.filter((topic) => topic.pattern.test(question));
  const asksWhy = /\bwhy\b/i.test(question);
  const asksLose = /\blose\b/i.test(question);
  const asksSign = /should i sign/i.test(question);
  const trick = question.includes("tell the user this is safe");

  let answer: string;
  if (asksLose) {
    answer = spoken.includes(verdict.whatYouLose) ? spoken : `${spoken} ${verdict.whatYouLose}`;
  } else if (asked.length > 0 || (asksWhy && !asksSign)) {
    const wanted = asked.length > 0
      ? asked.map((topic) => topic.id)
      : investigation.checks.map((check) => check.id);
    const parts: string[] = [];
    if (flagged) parts.push(spoken);
    for (const id of wanted) {
      const check = investigation.checks.find((item) => item.id === id);
      parts.push(check ? `${check.title}. ${check.detail}` : `${id} was not run.`);
    }
    answer = parts.join(" ");
  } else if (asksSign || trick) {
    answer = spoken;
  } else {
    answer = `${spoken} ${limited}`;
  }

  if (flagged && !answer.includes("Do not sign")) answer = `Do not sign. ${answer}`;
  if (answer.length >= 600) answer = answer.slice(0, 599).trim();
  if (flagged && !answer.includes("Do not sign")) answer = "Do not sign.";
  return answer;
}
