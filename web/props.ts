import type { Investigation, TokenApproval } from "../shared/types.ts";

/**
 * Props the page frame passes in. Lovable's files use these names:
 * ClaimPage, TrickPage, GuardianPanel, ApprovalList, LevelBadge, levels.ts.
 * They land in web/ui/ later. LevelBadge and levels.ts are used inside the panels.
 */
export interface ClaimPageProps {
  onClaim: () => void;
  busy: boolean;
}

export interface GuardianPanelProps {
  investigation: Investigation | null;
  error: string | null;
}

export interface ApprovalListProps {
  approvals: TokenApproval[];
  error: string | null;
  onRevoke: (approval: TokenApproval) => void;
}
