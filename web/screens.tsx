import {
  ApprovalPlaceholder,
  ClaimPlaceholder,
  GuardianPlaceholder,
  TrickPlaceholder,
} from "./placeholders.tsx";

/**
 * Stand-ins until Lovable's components move into web/ui/.
 * Replace these four with ClaimPage, TrickPage, GuardianPanel and ApprovalList.
 * Keep the props in props.ts. LevelBadge and levels.ts arrive with those files.
 */
export const ClaimPage = ClaimPlaceholder;
export const TrickPage = TrickPlaceholder;
export const GuardianPanel = GuardianPlaceholder;
export const ApprovalList = ApprovalPlaceholder;
