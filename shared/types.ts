// The contract between checks/, agent/, web/ and call/.
// Frozen at 12:30 on hackathon day. After that only the integration owner edits it, on branch dev-shared.

export type Address = `0x${string}`;
export type Hex = `0x${string}`;

export type RiskLevel = "safe" | "caution" | "danger";

/** "unknown" means the source failed or has no data. It must never be shown as safe. */
export type CheckLevel = RiskLevel | "unknown";

/** The transaction the user is about to sign. The web page sends it; nobody reads addresses off the screen. */
export interface TxRequest {
  chainId: number;
  from: Address;
  to: Address;
  data: Hex;
  /** Native amount in wei as a decimal string, because JSON has no bigint. */
  value: string;
  /** The page that asked for the signature. */
  origin: string;
}

export type CheckId =
  | "decode_tx"
  | "contract_age"
  | "contract_verified"
  | "address_reputation"
  | "web_reports";

export interface CheckResult {
  id: CheckId;
  level: CheckLevel;
  /** Card headline in plain language, for example "Full access to all your USDT". */
  title: string;
  detail: string;
  /** Where the fact comes from, for example "GoPlus". */
  source: string;
  /** Forces a "danger" verdict. Only code sets this, and the model cannot clear it. */
  redFlag: boolean;
}

export interface Verdict {
  level: RiskLevel;
  /** For example "Do not sign". */
  headline: string;
  whatYouLose: string;
  nextStep: "reject" | "double_check" | "ok_to_sign";
  /** One or two short sentences for the voice call. */
  spoken: string;
}

export interface Investigation {
  id: string;
  status: "running" | "done" | "failed";
  tx: TxRequest;
  /** Grows while the agent works, so the page can show checks one by one. */
  checks: CheckResult[];
  verdict: Verdict | null;
}

export interface TokenApproval {
  chainId: number;
  token: Address;
  tokenSymbol: string;
  spender: Address;
  /** "unlimited" or the amount in token units as a decimal string. */
  allowance: string;
  level: CheckLevel;
  reason: string;
}

/** checks/index.ts exports these two functions. They never throw: a failed source returns level "unknown". */
export type RunCheck = (id: CheckId, tx: TxRequest) => Promise<CheckResult>;
export type ListApprovals = (chainId: number, owner: Address) => Promise<TokenApproval[]>;
