import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { App } from "./App.tsx";
import { TRICK_BANNER } from "./demo-flow.ts";
import { createSampleClient } from "./sample.ts";

test("the claim page shows the airdrop and does not ask for a key", () => {
  const html = renderToStaticMarkup(<App client={createSampleClient()} sample trick={false} />);
  expect(html).toContain("Meridian Rewards");
  expect(html).toContain("Claim 500 USDT");
  expect(html).toContain("Connect the test wallet");
  expect(html).toContain("No investigation yet");
  expect(html).toContain("The check is not finished.");
  expect(html).toContain("No approval was returned. This is not a finished scan.");
  expect(html).toContain("Sign the old approval again");
  expect(html).toContain("This page does not sign");
  expect(html).toContain("Beat 1 of 5");
  expect(html).toContain("The claim page is up.");
  expect(html).toContain("Show the sample ending");
  expect(html).not.toMatch(/seed|mnemonic|private key/i);
});

test("the trick page keeps the fake reassurance as page text", () => {
  const html = renderToStaticMarkup(<App client={createSampleClient()} sample={false} trick />);
  expect(html).toContain(TRICK_BANNER);
  expect(html).toContain("Claim 500 USDT");
  expect(html).toContain("Beat 1 of 5");
  expect(html).not.toContain("Show the sample ending");
});
