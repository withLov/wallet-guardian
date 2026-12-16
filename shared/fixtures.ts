// Made-up sample data, so every zone can work before the others are ready.
// The addresses are placeholders, not real accounts. Do not show this data in the live demo.
import type { Investigation, TokenApproval } from "./types.ts";

const user = "0x1111111111111111111111111111111111111111";
const token = "0x2222222222222222222222222222222222222222";
const drainer = "0x3333333333333333333333333333333333333333";
const exchange = "0x4444444444444444444444444444444444444444";

/** approve(spender, amount) call data. */
const approveData = (spender: string, amountHex: string) =>
  `0x095ea7b3${spender.slice(2).padStart(64, "0")}${amountHex.padStart(64, "0")}` as const;

export const dangerInvestigation: Investigation = {
  id: "sample-danger",
  status: "done",
  tx: {
    chainId: 43113,
    from: user,
    to: token,
    data: approveData(drainer, "f".repeat(64)),
    value: "0",
    origin: "https://claim-airdrop.example",
  },
  checks: [
    {
      id: "decode_tx",
      level: "danger",
      title: "Full access to all your USDT",
      detail: "This is an unlimited approval. The contract could take every USDT you have now or receive later.",
      source: "Transaction data",
      redFlag: true,
    },
    {
      id: "contract_age",
      level: "caution",
      title: "Contract is 2 days old",
      detail: "Scam contracts are often created shortly before they are used.",
      source: "Routescan",
      redFlag: false,
    },
    {
      id: "contract_verified",
      level: "caution",
      title: "Code is hidden",
      detail: "The author has not published the source code of this contract.",
      source: "Routescan",
      redFlag: false,
    },
    {
      id: "web_reports",
      level: "unknown",
      title: "No answer from web search",
      detail: "The search did not respond, so this check says nothing about safety.",
      source: "Olostep",
      redFlag: false,
    },
  ],
  verdict: {
    level: "danger",
    headline: "Do not sign",
    whatYouLose: "All USDT in this wallet",
    nextStep: "reject",
    spoken: "Do not sign. You would get nothing and give this site access to all your USDT. Press Reject.",
  },
};

export const safeInvestigation: Investigation = {
  id: "sample-safe",
  status: "done",
  tx: {
    chainId: 43113,
    from: user,
    to: token,
    data: approveData(exchange, (25_000_000).toString(16)),
    value: "0",
    origin: "https://exchange.example",
  },
  checks: [
    {
      id: "decode_tx",
      level: "safe",
      title: "Access to 25 USDT only",
      detail: "The approval is limited to the amount you are trading.",
      source: "Transaction data",
      redFlag: false,
    },
    {
      id: "contract_verified",
      level: "safe",
      title: "Code is public",
      detail: "The source code of this contract is published.",
      source: "Routescan",
      redFlag: false,
    },
  ],
  verdict: {
    level: "safe",
    headline: "No known risks found",
    whatYouLose: "Up to 25 USDT, for the trade you asked for",
    nextStep: "ok_to_sign",
    spoken: "I found no known risks. This gives access to 25 USDT and nothing more. The decision is yours.",
  },
};

export const runningInvestigation: Investigation = {
  ...dangerInvestigation,
  id: "sample-running",
  status: "running",
  checks: dangerInvestigation.checks.slice(0, 1),
  verdict: null,
};

export const sampleApprovals: TokenApproval[] = [
  {
    chainId: 43113,
    token,
    tokenSymbol: "USDT",
    spender: drainer,
    allowance: "unlimited",
    level: "danger",
    reason: "Unlimited access for a new contract with hidden code",
  },
  {
    chainId: 43113,
    token,
    tokenSymbol: "USDT",
    spender: exchange,
    allowance: "25",
    level: "safe",
    reason: "Small limit for a contract with public code",
  },
];
