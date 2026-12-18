import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { BeatStrip, beatLine } from "./BeatStrip.tsx";
import { SampleEnding } from "./SampleEnding.tsx";

test("each beat has its own line and none of them says safe", () => {
  const lines = [1, 2, 3, 4, 5].flatMap((beat) =>
    beat === 5
      ? [beatLine(5, true), beatLine(5, false)]
      : [beatLine(beat as 1 | 2 | 3 | 4, false)],
  );
  expect(lines).toEqual([
    "The claim page is up.",
    "Checks are still running.",
    "The answer is do not sign.",
    "An old approval is on screen.",
    "Sample ending. Nothing was signed on a chain.",
    "Revoked after the chain confirmed it.",
  ]);
  for (const line of lines) expect(line).not.toMatch(/\bsafe\b/i);
});

test("the strip shows the beat number", () => {
  const html = renderToStaticMarkup(<BeatStrip beat={3} sample={false} />);
  expect(html).toContain("Beat 3 of 5");
  expect(html).toContain("The answer is do not sign.");
  expect(html).toContain("Demo");
});

test("the sample ending button is only its own label", () => {
  const html = renderToStaticMarkup(<SampleEnding onPlay={() => {}} />);
  expect(html).toContain("Show the sample ending");
  expect(html).not.toMatch(/eth_sendTransaction|seed|mnemonic|private/i);
});
