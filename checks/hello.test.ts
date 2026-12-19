import { expect, test } from "vitest";
import { helloBanner, showHello } from "./hello.ts";

test("the banner fills every row with привет", () => {
  const banner = helloBanner(20, 4);
  const lines = banner.split("\n");
  expect(lines).toHaveLength(4);
  for (const line of lines) {
    expect(line).toHaveLength(20);
    expect(line).toContain("ПРИВЕТ");
  }
});

test("showHello prints привет across the console", () => {
  const lines: string[] = [];
  const original = console.log;
  console.log = (...parts: unknown[]) => {
    lines.push(parts.map(String).join(" "));
  };
  try {
    showHello();
    const printed = lines.join("\n");
    expect(printed).toContain("ПРИВЕТ");
    expect(printed.split("\n").filter((line) => line.includes("ПРИВЕТ")).length).toBeGreaterThan(10);
  } finally {
    console.log = original;
  }
});
