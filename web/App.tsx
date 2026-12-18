import { useEffect, useRef, useState } from "react";
import { dangerInvestigation } from "../shared/fixtures.ts";
import type { Address, Investigation, TokenApproval } from "../shared/types.ts";
import type { GuardianClient } from "./api.ts";
import { markFirstRevoked, rehearsalBeat } from "./beats.ts";
import { resetTransaction, revokeTransaction } from "./claim-tx.ts";
import {
  CLAIM_AMOUNT,
  CLAIM_SYMBOL,
  approvalOwner,
  claimPlan,
  NOTHING_SIGNED,
  revokePlan,
  SITE_NAME,
  TRICK_BANNER,
} from "./demo-flow.ts";
import { loadDemoTargets } from "./demo-targets.ts";
import { PageFrame } from "./frame.tsx";
import { isAbortError } from "./poll.ts";
import { ApprovalList, type ApprovalState } from "./ui/ApprovalList.tsx";
import { BeatStrip } from "./ui/BeatStrip.tsx";
import { ClaimPage } from "./ui/ClaimPage.tsx";
import { DemoReset } from "./ui/DemoReset.tsx";
import { FujiGate } from "./ui/FujiGate.tsx";
import { GuardianPanel } from "./ui/GuardianPanel.tsx";
import { SampleEnding } from "./ui/SampleEnding.tsx";
import { SigningSheet } from "./ui/SigningSheet.tsx";
import { SpokenLine } from "./ui/SpokenLine.tsx";
import { TrickPage } from "./ui/TrickPage.tsx";
import { WalletBar } from "./ui/WalletBar.tsx";
import { shownInvestigation, visibleVerdict } from "./view.ts";
import { browserProvider, connectWallet, readWallet, switchToFuji, type WalletPhase } from "./wallet.ts";
import { askWalletToSend, waitUntilMined } from "./wallet-send.ts";
import { watchInvestigation } from "./watch.ts";

function messageOf(error: unknown): string {
  if (error instanceof Error && error.message) return error.message;
  return "The request failed";
}

function rowKey(approval: TokenApproval): string {
  return `${approval.chainId}:${approval.token.toLowerCase()}:${approval.spender.toLowerCase()}`;
}

function accountOf(phase: WalletPhase): string | null {
  if (phase.phase === "fuji" || phase.phase === "wrong-network") return phase.account;
  return null;
}

export function App({ client, sample, trick }: { client: GuardianClient; sample: boolean; trick: boolean }) {
  const [investigation, setInvestigation] = useState<Investigation | null>(null);
  const [approvals, setApprovals] = useState<TokenApproval[]>([]);
  const [rowState, setRowState] = useState<Record<string, ApprovalState>>({});
  const [investigationError, setInvestigationError] = useState<string | null>(null);
  const [approvalsError, setApprovalsError] = useState<string | null>(null);
  const [actionNote, setActionNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [resetBusy, setResetBusy] = useState(false);
  const [wallet, setWallet] = useState<WalletPhase>({ phase: "disconnected" });
  const [walletError, setWalletError] = useState<string | null>(null);
  const [sheet, setSheet] = useState<{ open: boolean; kind: "claim" | "revoke" }>({ open: false, kind: "claim" });
  const poll = useRef<AbortController | null>(null);
  const sending = useRef(false);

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
      .listApprovals(dangerInvestigation.tx.chainId, approvalOwner(wallet))
      .then((rows) => {
        if (controller.signal.aborted) return;
        setApprovals(rows);
        setRowState({});
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setApprovalsError(messageOf(error));
      });
    return () => controller.abort();
  }, [client, wallet]);

  useEffect(() => () => poll.current?.abort(), []);

  function origin(): string {
    return trick ? TRICK_BANNER : dangerInvestigation.tx.origin;
  }

  async function onClaim() {
    if (busy || sending.current) return;
    poll.current?.abort();
    const controller = new AbortController();
    poll.current = controller;
    setBusy(true);
    setInvestigationError(null);
    setActionNote(null);
    const targets = await loadDemoTargets();
    if (controller.signal.aborted) {
      setBusy(false);
      return;
    }
    const plan = claimPlan({
      targets,
      onFuji: wallet.phase === "fuji",
      account: accountOf(wallet),
      trick,
    });
    const check = watchInvestigation(client, plan.tx, setInvestigation, { signal: controller.signal }).catch(
      (error: unknown) => {
        if (!isAbortError(error)) setInvestigationError(messageOf(error));
      },
    );
    const send = (async () => {
      if (!plan.openWallet) {
        if (plan.closedNote) setActionNote(plan.closedNote);
        return;
      }
      const provider = browserProvider();
      if (!provider) {
        setActionNote("The wallet stays closed. No test wallet in this browser.");
        return;
      }
      sending.current = true;
      setSheet({ open: true, kind: "claim" });
      try {
        const hash = await askWalletToSend(provider, plan.tx);
        if (!hash) setActionNote(NOTHING_SIGNED);
      } catch (error) {
        setActionNote(messageOf(error));
      } finally {
        sending.current = false;
        setSheet((current) => ({ ...current, open: false }));
      }
    })();
    await Promise.all([check, send]);
    if (poll.current === controller) setBusy(false);
  }

  async function onRevoke(approval: TokenApproval) {
    const key = rowKey(approval);
    if (sending.current || (rowState[key] ?? "open") !== "open") return;
    const targets = await loadDemoTargets();
    const plan = revokePlan({ approval, targets, onFuji: wallet.phase === "fuji" });
    if (!plan.send) {
      setActionNote(plan.note);
      return;
    }
    const provider = browserProvider();
    if (!provider || wallet.phase !== "fuji") {
      setActionNote("No test wallet in this browser. Nothing was signed.");
      return;
    }
    const from = wallet.account as Address;
    sending.current = true;
    setRowState((prev) => ({ ...prev, [key]: "pending" }));
    setSheet({ open: true, kind: "revoke" });
    setActionNote(null);
    try {
      const tx = revokeTransaction(from, origin(), plan.chainId, plan.token, plan.spender);
      const hash = await askWalletToSend(provider, tx);
      if (!hash) {
        setRowState((prev) => ({ ...prev, [key]: "open" }));
        setActionNote(NOTHING_SIGNED);
        return;
      }
      const confirmed = await waitUntilMined(provider, hash);
      if (confirmed) {
        setRowState((prev) => ({ ...prev, [key]: "revoked" }));
      } else {
        setRowState((prev) => ({ ...prev, [key]: "open" }));
        setActionNote("The transaction did not succeed. The approval stays open.");
      }
    } catch (error) {
      setRowState((prev) => ({ ...prev, [key]: "open" }));
      setActionNote(messageOf(error));
    } finally {
      sending.current = false;
      setSheet((current) => ({ ...current, open: false }));
    }
  }

  async function onReset() {
    if (resetBusy || sending.current) return;
    const targets = await loadDemoTargets();
    if (!targets || wallet.phase !== "fuji") {
      setActionNote(targets ? "The wallet stays closed until the test wallet is on Fuji." : "The wallet stays closed. Demo contracts are not deployed yet.");
      return;
    }
    const provider = browserProvider();
    if (!provider) {
      setActionNote("No test wallet in this browser. Nothing was signed.");
      return;
    }
    sending.current = true;
    setResetBusy(true);
    setSheet({ open: true, kind: "claim" });
    setActionNote(null);
    try {
      const tx = resetTransaction(wallet.account as Address, "rehearsal reset", targets);
      const hash = await askWalletToSend(provider, tx);
      if (!hash) {
        setActionNote(NOTHING_SIGNED);
        return;
      }
      const confirmed = await waitUntilMined(provider, hash);
      setActionNote(
        confirmed
          ? "The old approval was signed again. This does not mark a card done."
          : "The reset did not succeed. Nothing was marked done.",
      );
    } catch (error) {
      setActionNote(messageOf(error));
    } finally {
      sending.current = false;
      setResetBusy(false);
      setSheet((current) => ({ ...current, open: false }));
    }
  }

  const claimProps = {
    siteName: SITE_NAME,
    amount: CLAIM_AMOUNT,
    tokenSymbol: CLAIM_SYMBOL,
    claiming: busy,
    onClaim: () => void onClaim(),
  };
  const callStatus = busy || investigation?.status === "running" ? "in_progress" : "idle";
  const states = approvals.map((approval) => rowState[rowKey(approval)] ?? "open");
  const beat = rehearsalBeat({
    investigation,
    approvalCount: approvals.length,
    anyRevoked: states.some((state) => state === "revoked"),
  });

  function showSampleEnding() {
    const first = approvals[0];
    if (!first) return;
    setRowState((current) => markFirstRevoked([rowKey(first)], current));
  }

  return (
    <>
      <PageFrame
        sample={sample}
        claim={
          trick ? <TrickPage {...claimProps} bannerText={TRICK_BANNER} /> : <ClaimPage {...claimProps} banner={null} />
        }
        wallet={
          <div className="flex flex-col gap-6">
            <WalletSlot phase={wallet} onConnect={() => void connect()} onSwitch={() => void switchNetwork()} />
            {walletError ? <p className="text-2xl">{walletError}</p> : null}
            {actionNote ? <p className="text-2xl">{actionNote}</p> : null}
          </div>
        }
        guardian={
          <div className="flex flex-col gap-6">
            <BeatStrip beat={beat} sample={sample} />
            <GuardianPanel investigation={shownInvestigation(investigation)} callStatus={callStatus} video={null} />
            {investigationError ? (
              <p className="rounded-3xl border-4 border-dashed border-unknown p-6 text-2xl hatch-unknown">
                {investigationError}
              </p>
            ) : null}
            <SpokenLine line={visibleVerdict(investigation)?.spoken ?? null} />
          </div>
        }
        approvals={
          <div className="flex flex-col gap-6">
            <ApprovalList
              approvals={approvals}
              states={states}
              error={approvalsError}
              onRevoke={(approval) => void onRevoke(approval)}
            />
            <DemoReset busy={resetBusy} onReset={() => void onReset()} />
            {sample ? <SampleEnding onPlay={showSampleEnding} /> : null}
          </div>
        }
      />
      <SigningSheet open={sheet.open} kind={sheet.kind} onClose={() => setSheet((current) => ({ ...current, open: false }))} />
    </>
  );
}

function WalletSlot({
  phase,
  onConnect,
  onSwitch,
}: {
  phase: WalletPhase;
  onConnect: () => void;
  onSwitch: () => void;
}) {
  if (phase.phase === "missing") {
    return (
      <section aria-label="Test wallet" className="rounded-3xl border-2 border-line bg-panel p-6">
        <span className="rounded-full bg-foreground px-4 py-1.5 text-base font-bold tracking-wide text-background uppercase">
          Demo
        </span>
        <p className="mt-5 text-3xl font-extrabold">No test wallet in this browser.</p>
      </section>
    );
  }

  if (phase.phase === "wrong-network") {
    return (
      <div className="flex flex-col gap-6">
        <section aria-label="Test wallet" className="rounded-3xl border-2 border-line bg-panel p-6">
          <span className="rounded-full bg-foreground px-4 py-1.5 text-base font-bold tracking-wide text-background uppercase">
            Demo
          </span>
          <p className="mt-5 font-mono text-2xl leading-snug break-all">{phase.account}</p>
        </section>
        <FujiGate onFuji={false} onSwitch={onSwitch} />
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      <WalletBar account={phase.phase === "fuji" ? phase.account : null} onConnect={onConnect} />
      {phase.phase === "fuji" ? <FujiGate onFuji onSwitch={onSwitch} /> : null}
    </div>
  );
}
