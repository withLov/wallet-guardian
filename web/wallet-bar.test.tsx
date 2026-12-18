import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { WalletBar } from "./wallet-bar.tsx";

const account = "0x1111111111111111111111111111111111111111";

test("a missing wallet does not pretend to be connected", () => {
  const html = renderToStaticMarkup(<WalletBar phase={{ phase: "missing" }} onConnect={() => {}} onSwitch={() => {}} />);
  expect(html).toContain("Demo");
  expect(html).toContain("No test wallet in this browser.");
  expect(html).not.toContain("Connect the test wallet");
  expect(html).not.toContain("Fuji test wallet");
});

test("the connect button is the disconnected state", () => {
  const html = renderToStaticMarkup(
    <WalletBar phase={{ phase: "disconnected" }} onConnect={() => {}} onSwitch={() => {}} />,
  );
  expect(html).toContain("Connect the test wallet");
  expect(html).not.toContain("Fuji test wallet");
});

test("another network shows the full address and asks for Fuji", () => {
  const html = renderToStaticMarkup(
    <WalletBar phase={{ phase: "wrong-network", account, chainId: 1 }} onConnect={() => {}} onSwitch={() => {}} />,
  );
  expect(html).toContain(account);
  expect(html).toContain("Switch the test wallet to Fuji");
  expect(html).toContain("Switch to Fuji");
  expect(html).not.toContain("Fuji test wallet");
});

test("Fuji shows the full address", () => {
  const html = renderToStaticMarkup(
    <WalletBar phase={{ phase: "fuji", account }} onConnect={() => {}} onSwitch={() => {}} />,
  );
  expect(html).toContain("Fuji test wallet");
  expect(html).toContain(account);
  expect(html).not.toContain("Switch to Fuji");
});
