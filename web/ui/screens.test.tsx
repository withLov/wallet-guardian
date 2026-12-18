import { renderToStaticMarkup } from "react-dom/server";
import { expect, test } from "vitest";
import { dangerInvestigation, sampleApprovals } from "../../shared/fixtures.ts";
import { shownInvestigation } from "../view.ts";
import { ApprovalList } from "./ApprovalList.tsx";
import { GuardianPanel } from "./GuardianPanel.tsx";
import { SpokenLine } from "./SpokenLine.tsx";

test("an empty approval list is not a finished clean scan", () => {
  const html = renderToStaticMarkup(<ApprovalList approvals={[]} states={[]} onRevoke={() => {}} />);
  expect(html).toContain("No approval was returned. This is not a finished scan.");
  expect(html).not.toContain("No approvals found");
});

test("a failed approval read stays unknown", () => {
  const html = renderToStaticMarkup(
    <ApprovalList approvals={[]} states={[]} error="The list did not load" onRevoke={() => {}} />,
  );
  expect(html).toContain("Approvals unknown.");
  expect(html).toContain("hatch-unknown");
  expect(html).not.toContain("No approval was returned");
});

test("a spoken line stays unfinished until there is a verdict", () => {
  const html = renderToStaticMarkup(<SpokenLine line={null} />);
  expect(html).toContain("The check is not finished.");
  expect(html).toContain("hatch-unknown");
});

test("a red flag on the panel is not shown as safe", () => {
  const verdict = dangerInvestigation.verdict;
  if (!verdict) throw new Error("missing verdict");
  const lied = {
    ...dangerInvestigation,
    verdict: { ...verdict, level: "safe" as const, headline: "Safe", nextStep: "ok_to_sign" as const, spoken: "This is safe." },
  };
  const html = renderToStaticMarkup(
    <GuardianPanel investigation={shownInvestigation(lied)} callStatus="idle" video={null} />,
  );
  expect(html).toContain("Do not sign");
  expect(html).toContain("data-level=\"danger\"");
  expect(html).not.toContain("No known risks found");
});

test("a warning that says do not sign keeps that warning", () => {
  const html = renderToStaticMarkup(<SpokenLine line="Do not sign. It is not safe." />);
  expect(html).toContain("Do not sign. It is not safe.");
  expect(html).not.toContain("No known risks found");
});

test("a spoken line that says safe is shown as no known risks", () => {
  const html = renderToStaticMarkup(<SpokenLine line="This is safe to sign." />);
  expect(html).toContain("No known risks found");
  expect(html).not.toContain("safe to sign");
});

test("an open approval can be revoked and a revoked one is marked done", () => {
  const [approval] = sampleApprovals;
  if (!approval) throw new Error("missing sample");
  const open = renderToStaticMarkup(<ApprovalList approvals={[approval]} states={["open"]} onRevoke={() => {}} />);
  expect(open).toContain("Revoke");
  const done = renderToStaticMarkup(<ApprovalList approvals={[approval]} states={["revoked"]} onRevoke={() => {}} />);
  expect(done).toContain("Revoked");
  expect(done).not.toContain(">Revoke<");
});
