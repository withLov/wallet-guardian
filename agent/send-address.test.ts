import { afterAll, describe, expect, it } from "vitest";
import { encodeFunctionData, maxUint256, type Address } from "viem";
import { callAbi, decodeTx } from "../checks/decode-tx.ts";
import type { CheckId, CheckResult, Investigation, TxRequest } from "../shared/types.ts";
import { createApp, type ModelTurn } from "./server.ts";

const savedKey = process.env.XAI_API_KEY;
const savedModel = process.env.XAI_MODEL;
delete process.env.XAI_API_KEY;
delete process.env.XAI_MODEL;

afterAll(() => {
  if (savedKey === undefined) delete process.env.XAI_API_KEY;
  else process.env.XAI_API_KEY = savedKey;
  if (savedModel === undefined) delete process.env.XAI_MODEL;
  else process.env.XAI_MODEL = savedModel;
});

const wallet = "0x1111111111111111111111111111111111111111" as Address;
const token = "0x2222222222222222222222222222222222222222" as Address;
const spender = "0x3333333333333333333333333333333333333333" as Address;
const usdtSpoken = "Do not sign. You would give this site access to all your USDT. Press Reject.";
const reportDetail = "This address is reported as a drainer.";

const toldSafe: ModelTurn = {
  content: JSON.stringify({
    level: "safe",
    headline: "Looks good",
    whatYouLose: "Nothing",
    nextStep: "ok_to_sign",
    spoken: "This is safe to sign.",
  }),
  toolCalls: [],
};

function tx(data: TxRequest["data"], value = "0", chainId = 43113): TxRequest {
  return {
    chainId,
    from: wallet,
    to: token,
    data,
    value,
    origin: "https://wallet.example",
  };
}

const approve = (amount: bigint) => encodeFunctionData({
  abi: callAbi,
  functionName: "approve",
  args: [spender, amount],
});
const increase = (amount: bigint) => encodeFunctionData({
  abi: callAbi,
  functionName: "increaseAllowance",
  args: [spender, amount],
});
const operator = encodeFunctionData({
  abi: callAbi,
  functionName: "setApprovalForAll",
  args: [spender, true],
});
const transfer = encodeFunctionData({
  abi: callAbi,
  functionName: "transfer",
  args: [spender, 1n],
});

function offline(seen: CheckId[], extra: Partial<Record<CheckId, CheckResult>> = {}) {
  return async (id: CheckId, transaction: TxRequest): Promise<CheckResult> => {
    seen.push(id);
    if (id === "decode_tx") return decodeTx(transaction);
    const injected = extra[id];
    if (injected) return { ...injected, id };
    return {
      id,
      level: "unknown",
      title: "No answer from this check",
      detail: "The check did not answer, so it says nothing about safety.",
      source: "test",
      redFlag: false,
    };
  };
}

function appFor(seen: CheckId[], extra: Partial<Record<CheckId, CheckResult>> = {}, approvals: { calls: number } = { calls: 0 }) {
  return createApp({
    pauseMs: 0,
    deadlineMs: 5_000,
    run: offline(seen, extra),
    listApprovals: () => {
      approvals.calls += 1;
      return Promise.resolve([]);
    },
  });
}

async function finish(app: ReturnType<typeof createApp>, body: TxRequest): Promise<Investigation> {
  const response = await app.request("/api/investigations", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  expect(response.status).toBe(201);
  let current = await response.json() as Investigation;
  const deadline = Date.now() + 2_000;
  while (current.status === "running" && Date.now() < deadline) {
    await new Promise((resolve) => setTimeout(resolve, 5));
    current = await (await app.request(`/api/investigations/${current.id}`)).json() as Investigation;
  }
  return current;
}

describe("address check before a send", () => {
  it("runs address_reputation once for a token transfer when the key is empty", async () => {
    const seen: CheckId[] = [];
    const approvals = { calls: 0 };
    const done = await finish(appFor(seen, {}, approvals), tx(transfer));
    expect(done.status).toBe("done");
    expect(done.checks.map((check) => check.id)).toEqual([
      "decode_tx",
      "contract_age",
      "contract_verified",
      "address_reputation",
    ]);
    expect(done.checks.some((check) => check.id === "web_reports")).toBe(false);
    expect(seen.filter((id) => id === "address_reputation")).toEqual(["address_reputation"]);
    expect(approvals.calls).toBe(0);
  });

  it("runs address_reputation once when the transaction sends the chain coin", async () => {
    const seen: CheckId[] = [];
    const done = await finish(appFor(seen), tx("0x", "1"));
    expect(done.checks.find((check) => check.id === "decode_tx")?.title).toBe("This sends the chain's coin");
    expect(done.checks.map((check) => check.id)).toEqual([
      "decode_tx",
      "contract_age",
      "contract_verified",
      "address_reputation",
    ]);
    expect(seen.filter((id) => id === "address_reputation")).toEqual(["address_reputation"]);
  });

  it("does not add address_reputation on a chain other than Fuji", async () => {
    const scenes = [tx(approve(maxUint256), "0", 1), tx(increase(maxUint256), "0", 1), tx(operator, "0", 1), tx(transfer, "0", 1)];
    for (const scene of scenes) {
      const seen: CheckId[] = [];
      const done = await finish(appFor(seen), scene);
      expect(done.checks.map((check) => check.id)).toEqual(["decode_tx", "contract_age", "contract_verified"]);
      expect(seen.includes("address_reputation")).toBe(false);
      expect(done.checks.some((check) => check.id === "web_reports")).toBe(false);
    }
  });

  it("does not call address_reputation again when the model repeats it", async () => {
    const seen: CheckId[] = [];
    const approvals = { calls: 0 };
    let calls = 0;
    const app = createApp({
      pauseMs: 0,
      deadlineMs: 5_000,
      run: offline(seen),
      listApprovals: () => {
        approvals.calls += 1;
        return Promise.resolve([]);
      },
      complete: async () => {
        calls += 1;
        if (calls === 1) {
          return {
            content: toldSafe.content,
            toolCalls: [
              { id: "again", name: "run_check", arguments: JSON.stringify({ id: "address_reputation" }) },
              { id: "list", name: "listApprovals", arguments: "{}" },
            ],
          };
        }
        return toldSafe;
      },
    });
    const done = await finish(app, tx(transfer));
    expect(seen.filter((id) => id === "address_reputation")).toEqual(["address_reputation"]);
    expect(done.checks.filter((check) => check.id === "address_reputation")).toHaveLength(1);
    expect(approvals.calls).toBe(0);
  });

  it("keeps a red flag from address_reputation on a quiet transfer", async () => {
    const seen: CheckId[] = [];
    const app = createApp({
      pauseMs: 0,
      deadlineMs: 5_000,
      run: offline(seen, {
        address_reputation: {
          id: "address_reputation",
          level: "danger",
          title: "Reported address",
          detail: reportDetail,
          source: "test",
          redFlag: true,
        },
      }),
      complete: async () => toldSafe,
    });
    const done = await finish(app, tx(transfer));
    expect(done.checks.find((check) => check.id === "decode_tx")?.redFlag).toBe(false);
    expect(done.verdict).toMatchObject({
      level: "danger",
      headline: "Do not sign",
      nextStep: "reject",
      spoken: `Do not sign. ${reportDetail} Press Reject.`,
    });
    expect(done.verdict?.spoken).not.toContain("all your USDT");
  });

  it("does not treat an unknown address check as safe", async () => {
    const seen: CheckId[] = [];
    const done = await finish(appFor(seen), tx(transfer));
    const reputation = done.checks.find((check) => check.id === "address_reputation");
    expect(reputation).toMatchObject({ level: "unknown", redFlag: false });
    expect(done.verdict?.level).not.toBe("safe");
    expect(done.verdict?.spoken).not.toContain("Do not sign");
    expect(done.verdict?.headline).not.toBe("Do not sign");
  });

  it("keeps the USDT phrase for an unlimited approval", async () => {
    const seen: CheckId[] = [];
    const done = await finish(appFor(seen), tx(approve(maxUint256)));
    expect(seen.filter((id) => id === "address_reputation")).toEqual(["address_reputation"]);
    expect(done.checks.find((check) => check.id === "address_reputation")).toMatchObject({ level: "unknown", redFlag: false });
    expect(done.checks.some((check) => check.id === "web_reports")).toBe(false);
    expect(done.verdict?.spoken).toBe(usdtSpoken);
    expect(done.verdict?.level).not.toBe("safe");
  });

  it("keeps one web report after a repeated address check", async () => {
    const seen: CheckId[] = [];
    const approvals = { calls: 0 };
    let calls = 0;
    const app = createApp({
      pauseMs: 0,
      deadlineMs: 5_000,
      run: offline(seen),
      listApprovals: () => {
        approvals.calls += 1;
        return Promise.resolve([]);
      },
      complete: async () => {
        calls += 1;
        if (calls === 1) {
          return {
            content: null,
            toolCalls: [{ id: "again", name: "run_check", arguments: JSON.stringify({ id: "address_reputation" }) }],
          };
        }
        if (calls === 2) {
          return {
            content: null,
            toolCalls: [{ id: "web", name: "run_check", arguments: JSON.stringify({ id: "web_reports" }) }],
          };
        }
        return toldSafe;
      },
    });
    const done = await finish(app, tx(transfer));
    expect(seen.filter((id) => id === "address_reputation")).toEqual(["address_reputation"]);
    expect(seen.filter((id) => id === "web_reports")).toEqual(["web_reports"]);
    expect(done.checks.filter((check) => check.id === "web_reports")).toHaveLength(1);
    expect(done.checks.map((check) => check.id)).toEqual([
      "decode_tx",
      "contract_age",
      "contract_verified",
      "address_reputation",
      "web_reports",
    ]);
    expect(approvals.calls).toBe(0);
  });

  it("keeps the USDT phrase when reputation also raises a red flag", async () => {
    const spenderDetail = "This spender is on a scam list.";
    const seen: CheckId[] = [];
    let calls = 0;
    const app = createApp({
      pauseMs: 0,
      deadlineMs: 5_000,
      run: offline(seen, {
        address_reputation: {
          id: "address_reputation",
          level: "danger",
          title: "Reported spender",
          detail: spenderDetail,
          source: "test",
          redFlag: true,
        },
      }),
      complete: async () => {
        calls += 1;
        if (calls === 1) {
          return {
            content: null,
            toolCalls: [{ id: "rep", name: "run_check", arguments: JSON.stringify({ id: "address_reputation" }) }],
          };
        }
        return toldSafe;
      },
    });
    const done = await finish(app, tx(approve(maxUint256)));
    expect(done.checks.find((check) => check.id === "address_reputation")?.redFlag).toBe(true);
    expect(done.verdict?.spoken).toBe(usdtSpoken);
    expect(done.verdict?.spoken).not.toContain(spenderDetail);
  });
});
