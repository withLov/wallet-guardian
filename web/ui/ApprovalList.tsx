import type { TokenApproval } from "../../shared/types.ts";
import { LevelBadge } from "./LevelBadge.tsx";
import { levelStyles, shortAddress } from "./levels.ts";

export type ApprovalState = "open" | "pending" | "revoked";

export interface ApprovalListProps {
  approvals: TokenApproval[];
  /** One state per approval, in the same order. A missing entry counts as "open". */
  states: ApprovalState[];
  onRevoke: (approval: TokenApproval, index: number) => void;
  /** A failed read. An empty list is not shown as a finished clean scan. */
  error?: string | null;
}

function allowanceText(approval: TokenApproval): string {
  return approval.allowance === "unlimited"
    ? `Unlimited ${approval.tokenSymbol}`
    : `Up to ${approval.allowance} ${approval.tokenSymbol}`;
}

export function ApprovalList({ approvals, states, onRevoke, error = null }: ApprovalListProps) {
  return (
    <section aria-label="Token approvals">
      <h2 className="text-3xl font-extrabold">Who can spend your tokens</h2>
      {error ? (
        <p className="mt-4 rounded-3xl border-4 border-dashed border-unknown hatch-unknown p-6 text-2xl">
          Approvals unknown. {error}
        </p>
      ) : null}
      {!error && approvals.length === 0 ? (
        <p className="mt-4 text-2xl text-panel-muted">No approval was returned. This is not a finished scan.</p>
      ) : null}
      {approvals.length > 0 ? (
        <ul className="mt-5 flex flex-col gap-5">
          {approvals.map((approval, index) => {
            const state = states[index] ?? "open";
            const key = `${approval.chainId}:${approval.token}:${approval.spender}`;

            if (state === "revoked") {
              return (
                <li key={key} data-state="revoked" className="flex items-center gap-5 rounded-3xl bg-safe p-6 text-safe-foreground">
                  <span
                    aria-hidden="true"
                    className="flex size-14 shrink-0 items-center justify-center rounded-full bg-safe-foreground text-3xl font-black text-safe"
                  >
                    ✓
                  </span>
                  <div className="min-w-0">
                    <p className="text-3xl font-extrabold">Revoked</p>
                    <p className="mt-1 text-xl font-medium">
                      {shortAddress(approval.spender)} can no longer spend your {approval.tokenSymbol}.
                    </p>
                  </div>
                </li>
              );
            }

            const style = levelStyles[approval.level];
            return (
              <li key={key} data-state={state} className={`rounded-3xl border-4 p-6 ${style.card}`}>
                <div className="flex items-start gap-5">
                  <LevelBadge level={approval.level} />
                  <div className="min-w-0 flex-1">
                    <p className="text-lg font-bold tracking-wide uppercase">{style.label}</p>
                    <p className="text-3xl leading-tight font-extrabold">{allowanceText(approval)}</p>
                    <p className="mt-2 text-xl text-panel-muted">{approval.reason}</p>
                    <p className="mt-2 font-mono text-lg text-panel-muted">Spender {shortAddress(approval.spender)}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onRevoke(approval, index)}
                  disabled={state === "pending"}
                  className="mt-5 w-full rounded-2xl bg-foreground px-6 py-4 text-2xl font-extrabold text-background transition hover:opacity-90 disabled:animate-pulse disabled:bg-panel-raised disabled:text-foreground"
                >
                  {state === "pending" ? "Confirm in your wallet…" : "Revoke"}
                </button>
              </li>
            );
          })}
        </ul>
      ) : null}
    </section>
  );
}
