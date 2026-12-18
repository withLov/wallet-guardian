import type { Investigation } from "../shared/types.ts";
import { visibleVerdict } from "./view.ts";

export type Beat = 1 | 2 | 3 | 4 | 5;

export type RowMark = "open" | "pending" | "revoked";

/**
 * Which of the five rehearsal beats is on screen.
 * A revoked row is the ending. A finished verdict that is not danger stays on beat 2.
 */
export function rehearsalBeat(input: {
  investigation: Investigation | null;
  approvalCount: number;
  anyRevoked: boolean;
}): Beat {
  if (input.anyRevoked) return 5;
  if (input.investigation === null) return 1;
  const verdict = visibleVerdict(input.investigation);
  if (verdict?.level === "danger" && verdict.nextStep === "reject") {
    return input.approvalCount > 0 ? 4 : 3;
  }
  return 2;
}

/** Marks the first listed approval revoked. An empty list stays as it is. */
export function markFirstRevoked(
  keys: readonly string[],
  states: Readonly<Record<string, RowMark>>,
): Record<string, RowMark> {
  const first = keys[0];
  if (first === undefined) return { ...states };
  return { ...states, [first]: "revoked" };
}
