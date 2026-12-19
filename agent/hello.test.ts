import { expect, test } from "vitest";
import type { Investigation } from "../shared/types.ts";
import { answerQuestion } from "./answer.ts";
import { helloBanner, showHello } from "./hello.ts";

const spoken = "Do not sign. You would give this site access to all your USDT. Press Reject.";

function investigation(): Investigation {
  return {
    id: "hello",
    status: "done",
    tx: {
      chainId: 43113,
      from: "0x1111111111111111111111111111111111111111",
      to: "0x2222222222222222222222222222222222222222",
      data: "0x",
      value: "0",
      origin: "https://example.test",
    },
    checks: [
      {
        id: "decode_tx",
        level: "danger",
        title: "Full access to all of this token",
        detail: "This is an unlimited approval.",
        source: "Transaction data",
        redFlag: true,
      },
    ],
    verdict: {
      level: "danger",
      headline: "Do not sign",
      whatYouLose: "All USDT in this wallet",
      nextStep: "reject",
      spoken,
    },
  };
}

test("the banner fills every row with привет", () => {
  const banner = helloBanner(20, 4);
  const lines = banner.split("\n");
  expect(lines).toHaveLength(4);
  for (const line of lines) {
    expect(line).toHaveLength(20);
    expect(line).toContain("ПРИВЕТ");
  }
});

test("asking привет fills the console and keeps the verdict", () => {
  const lines: string[] = [];
  const original = console.log;
  console.log = (...parts: unknown[]) => {
    lines.push(parts.map(String).join(" "));
  };
  try {
    const answer = answerQuestion("  Привет ", investigation());
    expect(lines.join("\n")).toContain("ПРИВЕТ");
    expect(answer).toContain(spoken);
    expect(answer).toContain("Do not sign");
  } finally {
    console.log = original;
  }
});

test("showHello prints привет", () => {
  const lines: string[] = [];
  const original = console.log;
  console.log = (...parts: unknown[]) => {
    lines.push(parts.map(String).join(" "));
  };
  try {
    showHello();
    expect(lines.join("\n")).toContain("ПРИВЕТ");
  } finally {
    console.log = original;
  }
});
