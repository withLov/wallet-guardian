import type { Address, Investigation, TokenApproval, TxRequest } from "../shared/types.ts";

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = "ApiError";
    this.status = status;
  }
}

export interface GuardianClient {
  startInvestigation(tx: TxRequest): Promise<Investigation>;
  getInvestigation(id: string): Promise<Investigation>;
  listApprovals(chainId: number, owner: Address): Promise<TokenApproval[]>;
}

export type FetchLike = (input: string, init?: RequestInit) => Promise<Response>;

const STATUSES = new Set(["running", "done", "failed"]);
const CHECK_IDS = new Set([
  "decode_tx",
  "contract_age",
  "contract_verified",
  "address_reputation",
  "web_reports",
]);
const CHECK_LEVELS = new Set(["safe", "caution", "danger", "unknown"]);
const RISK_LEVELS = new Set(["safe", "caution", "danger"]);
const NEXT_STEPS = new Set(["reject", "double_check", "ok_to_sign"]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function isHex(value: unknown): value is string {
  return typeof value === "string" && value.startsWith("0x");
}

function isTx(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    typeof value.chainId === "number" &&
    isHex(value.from) &&
    isHex(value.to) &&
    isHex(value.data) &&
    typeof value.value === "string" &&
    typeof value.origin === "string"
  );
}

function isCheck(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    typeof value.id === "string" &&
    CHECK_IDS.has(value.id) &&
    typeof value.level === "string" &&
    CHECK_LEVELS.has(value.level) &&
    typeof value.title === "string" &&
    typeof value.detail === "string" &&
    typeof value.source === "string" &&
    typeof value.redFlag === "boolean"
  );
}

function isVerdict(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return (
    typeof value.level === "string" &&
    RISK_LEVELS.has(value.level) &&
    typeof value.headline === "string" &&
    value.headline.length > 0 &&
    typeof value.whatYouLose === "string" &&
    typeof value.nextStep === "string" &&
    NEXT_STEPS.has(value.nextStep) &&
    typeof value.spoken === "string"
  );
}

function isInvestigation(value: unknown): value is Investigation {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.status !== "string" || !STATUSES.has(value.status)) {
    return false;
  }
  if (!isTx(value.tx) || !Array.isArray(value.checks) || !value.checks.every(isCheck)) return false;
  return value.verdict === null || isVerdict(value.verdict);
}

/** An unreadable body is refused. It is never turned into a safe investigation. */
export function parseInvestigation(value: unknown): Investigation {
  if (!isInvestigation(value)) throw new ApiError("The investigation response was not usable", 502);
  return value;
}

export function parseApprovals(value: unknown): TokenApproval[] {
  if (!Array.isArray(value) || !value.every(isApproval)) {
    throw new ApiError("The approval response was not usable", 502);
  }
  return value;
}

function isApproval(value: unknown): value is TokenApproval {
  if (!isRecord(value)) return false;
  return (
    typeof value.chainId === "number" &&
    isHex(value.token) &&
    typeof value.tokenSymbol === "string" &&
    isHex(value.spender) &&
    typeof value.allowance === "string" &&
    typeof value.level === "string" &&
    CHECK_LEVELS.has(value.level) &&
    typeof value.reason === "string"
  );
}

function endpoint(base: string, path: string): string {
  if (!base) return path;
  return `${base.replace(/\/$/, "")}${path}`;
}

async function readJson(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text) as unknown;
  } catch {
    return null;
  }
}

async function failOrBody(response: Response): Promise<unknown> {
  const body = await readJson(response);
  if (!response.ok) {
    const message = isRecord(body) && typeof body.error === "string" && body.error ? body.error : "The request failed";
    throw new ApiError(message, response.status);
  }
  return body;
}

export function createHttpClient(fetchImpl: FetchLike = fetch, base = ""): GuardianClient {
  return {
    async startInvestigation(tx) {
      const response = await fetchImpl(endpoint(base, "/api/investigations"), {
        method: "POST",
        headers: { "content-type": "application/json", accept: "application/json" },
        body: JSON.stringify(tx),
      });
      return parseInvestigation(await failOrBody(response));
    },
    async getInvestigation(id) {
      const response = await fetchImpl(endpoint(base, `/api/investigations/${encodeURIComponent(id)}`), {
        headers: { accept: "application/json" },
      });
      return parseInvestigation(await failOrBody(response));
    },
    async listApprovals(chainId, owner) {
      const query = new URLSearchParams({ chainId: String(chainId), owner });
      const response = await fetchImpl(endpoint(base, `/api/approvals?${query}`), {
        headers: { accept: "application/json" },
      });
      return parseApprovals(await failOrBody(response));
    },
  };
}
