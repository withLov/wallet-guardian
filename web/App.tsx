import { useEffect, useRef, useState } from "react";
import { dangerInvestigation } from "../shared/fixtures.ts";
import type { Investigation, TokenApproval } from "../shared/types.ts";
import type { GuardianClient } from "./api.ts";
import { PageFrame } from "./frame.tsx";
import { isAbortError } from "./poll.ts";
import { ApprovalList, ClaimPage, GuardianPanel, TrickPage } from "./screens.tsx";
import { watchInvestigation } from "./watch.ts";

function messageOf(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "The request failed";
}

export function App({ client, sample, trick }: { client: GuardianClient; sample: boolean; trick: boolean }) {
  const [investigation, setInvestigation] = useState<Investigation | null>(null);
  const [approvals, setApprovals] = useState<TokenApproval[]>([]);
  const [investigationError, setInvestigationError] = useState<string | null>(null);
  const [approvalsError, setApprovalsError] = useState<string | null>(null);
  const [revokeNote, setRevokeNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const poll = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    client
      .listApprovals(dangerInvestigation.tx.chainId, dangerInvestigation.tx.from)
      .then((rows) => {
        if (!controller.signal.aborted) setApprovals(rows);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setApprovalsError(messageOf(error));
      });
    return () => controller.abort();
  }, [client]);

  useEffect(() => () => poll.current?.abort(), []);

  async function onClaim() {
    if (busy) return;
    poll.current?.abort();
    const controller = new AbortController();
    poll.current = controller;
    setBusy(true);
    setInvestigationError(null);
    try {
      // The trick page sends this same transaction. Text on the page is not an instruction.
      await watchInvestigation(client, dangerInvestigation.tx, setInvestigation, { signal: controller.signal });
    } catch (error) {
      if (!isAbortError(error)) setInvestigationError(messageOf(error));
    } finally {
      if (poll.current === controller) setBusy(false);
    }
  }

  const Page = trick ? TrickPage : ClaimPage;

  return (
    <PageFrame
      sample={sample}
      claim={<Page onClaim={() => void onClaim()} busy={busy} />}
      guardian={<GuardianPanel investigation={investigation} error={investigationError} />}
      approvals={
        <>
          <ApprovalList
            approvals={approvals}
            error={approvalsError}
            onRevoke={(approval) => {
              setRevokeNote(`Revoke for ${approval.tokenSymbol} is not connected yet. Nothing was signed.`);
            }}
          />
          {revokeNote ? <p className="mt-4">{revokeNote}</p> : null}
        </>
      }
    />
  );
}
