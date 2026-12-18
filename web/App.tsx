import { useEffect, useRef, useState } from "react";
import { dangerInvestigation } from "../shared/fixtures.ts";
import type { Investigation, TokenApproval } from "../shared/types.ts";
import type { GuardianClient } from "./api.ts";
import { PageFrame } from "./frame.tsx";
import { isAbortError } from "./poll.ts";
import { ApprovalList, ClaimPage, GuardianPanel, TrickPage } from "./screens.tsx";
import { WalletBar } from "./wallet-bar.tsx";
import { browserProvider, connectWallet, readWallet, switchToFuji, type WalletPhase } from "./wallet.ts";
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
  const [wallet, setWallet] = useState<WalletPhase>({ phase: "disconnected" });
  const [walletError, setWalletError] = useState<string | null>(null);
  const poll = useRef<AbortController | null>(null);

  useEffect(() => {
    const provider = browserProvider();
    if (!provider) {
      setWallet({ phase: "missing" });
      return;
    }
    let gone = false;
    readWallet(provider)
      .then((phase) => {
        if (!gone) setWallet(phase);
      })
      .catch((error: unknown) => {
        if (!gone) setWalletError(messageOf(error));
      });
    return () => {
      gone = true;
    };
  }, []);

  async function connect() {
    const provider = browserProvider();
    if (!provider) {
      setWallet({ phase: "missing" });
      return;
    }
    setWalletError(null);
    try {
      setWallet(await connectWallet(provider));
    } catch (error) {
      setWalletError(messageOf(error));
    }
  }

  async function switchNetwork() {
    const provider = browserProvider();
    if (!provider) {
      setWallet({ phase: "missing" });
      return;
    }
    setWalletError(null);
    try {
      setWallet(await switchToFuji(provider));
    } catch (error) {
      setWalletError(messageOf(error));
    }
  }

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
      // Claim stays on the sample transaction until checks/demo-contracts.ts exists.
      // The wallet is not opened here, and this page does not sign.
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
      wallet={
        <>
          <WalletBar phase={wallet} onConnect={() => void connect()} onSwitch={() => void switchNetwork()} />
          {walletError ? <p className="mt-4 text-2xl">{walletError}</p> : null}
        </>
      }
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
