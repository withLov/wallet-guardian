import type { Investigation, TxRequest } from "../shared/types.ts";
import { dangerInvestigation, sampleApprovals } from "../shared/fixtures.ts";
import { ApiError, type GuardianClient } from "./api.ts";

interface Session {
  id: string;
  tx: TxRequest;
  script: Investigation;
  revealed: number;
}

/**
 * Replays one finished fixture, one check at a time.
 * The words in the transaction do not change the script.
 */
export function createSampleClient(script: Investigation = dangerInvestigation): GuardianClient {
  const sessions = new Map<string, Session>();

  function viewOf(session: Session): Investigation {
    const complete = session.revealed >= session.script.checks.length;
    const status = complete ? (session.script.status === "running" ? "done" : session.script.status) : "running";
    return {
      id: session.id,
      status,
      tx: { ...session.tx },
      checks: session.script.checks.slice(0, session.revealed).map((check) => ({ ...check })),
      verdict: status === "done" && session.script.verdict ? { ...session.script.verdict } : null,
    };
  }

  return {
    async startInvestigation(tx) {
      const session: Session = {
        id: `sample-${sessions.size + 1}`,
        tx: { ...tx },
        script,
        revealed: script.checks.length === 0 ? 0 : 1,
      };
      sessions.set(session.id, session);
      return viewOf(session);
    },
    async getInvestigation(id) {
      const session = sessions.get(id);
      if (!session) throw new ApiError("No such investigation", 404);
      if (session.revealed < session.script.checks.length) session.revealed += 1;
      return viewOf(session);
    },
    async listApprovals(chainId, owner) {
      const ownerMatches = owner.toLowerCase() === dangerInvestigation.tx.from.toLowerCase();
      if (chainId !== dangerInvestigation.tx.chainId || !ownerMatches) return [];
      return sampleApprovals.map((approval) => ({ ...approval }));
    },
  };
}
