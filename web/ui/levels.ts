import type { CheckLevel, Verdict } from "../../shared/types.ts";

export interface LevelStyle {
  /** Shown next to a single check or approval. Never the bare word "safe". */
  label: string;
  glyph: string;
  /** Border and tint for a card at this level. */
  card: string;
  /** The round glyph badge. */
  badge: string;
  /** Solid fill, used for the verdict block. */
  solid: string;
}

export const levelStyles: Record<CheckLevel, LevelStyle> = {
  safe: {
    label: "No risk found",
    glyph: "✓",
    card: "border-safe bg-safe/10",
    badge: "bg-safe text-safe-foreground",
    solid: "bg-safe text-safe-foreground",
  },
  caution: {
    label: "Caution",
    glyph: "!",
    card: "border-caution bg-caution/10",
    badge: "bg-caution text-caution-foreground",
    solid: "bg-caution text-caution-foreground",
  },
  danger: {
    label: "Danger",
    glyph: "✕",
    card: "border-danger bg-danger/15",
    badge: "bg-danger text-danger-foreground",
    solid: "bg-danger text-danger-foreground",
  },
  unknown: {
    label: "Unknown · no data",
    glyph: "?",
    card: "border-dashed border-unknown hatch-unknown",
    badge: "border-4 border-dashed border-unknown text-unknown",
    solid: "border-4 border-dashed border-unknown text-unknown hatch-unknown",
  },
};

export const NO_KNOWN_RISKS = "No known risks found";

/** A whole transaction is never called "safe", whatever the headline says. */
export function verdictHeadline(verdict: Verdict): string {
  if (/do not sign/i.test(verdict.headline)) return verdict.headline;
  return /\bsafe\b/i.test(verdict.headline) ? NO_KNOWN_RISKS : verdict.headline;
}

export const nextStepText: Record<Verdict["nextStep"], string> = {
  reject: "Press Reject in your wallet.",
  double_check: "Stop. Double-check before you sign.",
  ok_to_sign: "You can sign if you want to. The decision is yours.",
};

export function shortAddress(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}
