import type { ReactNode } from "react";
import type { Investigation } from "../../shared/types.ts";
import { LevelBadge } from "./LevelBadge.tsx";
import { levelStyles, nextStepText, verdictHeadline } from "./levels.ts";

export interface GuardianPanelProps {
  /** null means nothing has been investigated yet. */
  investigation: Investigation | null;
  callStatus: "idle" | "in_progress";
  /** The call zone mounts its video element here. Leave null to show the empty area. */
  video: ReactNode;
}

function hostOf(origin: string): string {
  try {
    return new URL(origin).host;
  } catch {
    return origin;
  }
}

export function GuardianPanel({ investigation, callStatus, video }: GuardianPanelProps) {
  const inCall = callStatus === "in_progress";

  return (
    <section aria-label="Guardian" className="flex flex-col gap-6">
      <header>
        <h1 className="text-4xl font-black tracking-tight">Guardian</h1>
        <p className="text-xl text-panel-muted">Checks a transaction before you sign it</p>
      </header>

      <div
        data-call={callStatus}
        className="relative flex aspect-video w-full items-center justify-center overflow-hidden rounded-3xl border-2 border-line bg-panel"
      >
        {video}
        {inCall ? (
          <p className="absolute top-4 left-4 flex items-center gap-3 rounded-full bg-background/80 px-5 py-2 text-xl font-bold">
            <span className="size-4 animate-pulse rounded-full bg-safe" aria-hidden="true" />
            Call in progress
          </p>
        ) : (
          <p className="text-2xl font-semibold text-panel-muted">No call yet</p>
        )}
      </div>

      <Status investigation={investigation} />

      {investigation && investigation.checks.length > 0 ? (
        <ol aria-label="Checks" className="flex flex-col gap-4">
          {investigation.checks.map((check) => {
            const style = levelStyles[check.level];
            return (
              <li
                key={check.id}
                data-level={check.level}
                className={`flex items-start gap-5 rounded-3xl border-4 p-6 ${style.card}`}
              >
                <LevelBadge level={check.level} />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-x-3 text-lg font-bold tracking-wide uppercase">
                    {style.label}
                    {check.redFlag ? (
                      <span className="rounded-full bg-danger px-3 py-0.5 text-danger-foreground">Red flag</span>
                    ) : null}
                  </p>
                  <h3 className="text-3xl leading-tight font-extrabold">{check.title}</h3>
                  <p className="mt-2 text-xl leading-snug">{check.detail}</p>
                  <p className="mt-2 text-lg text-panel-muted">Source: {check.source}</p>
                </div>
              </li>
            );
          })}
        </ol>
      ) : null}
    </section>
  );
}

function Status({ investigation }: { investigation: Investigation | null }) {
  if (!investigation) {
    return (
      <div data-status="none" className="rounded-3xl border-2 border-line bg-panel p-8">
        <h2 className="text-4xl font-extrabold">No investigation yet</h2>
        <p className="mt-3 text-2xl text-panel-muted">
          When a page asks you to sign something, I will check it here first.
        </p>
      </div>
    );
  }

  const from = <p className="text-xl font-semibold opacity-80">Request from {hostOf(investigation.tx.origin)}</p>;

  if (investigation.status === "failed") {
    return (
      <div data-status="failed" className={`rounded-3xl p-8 ${levelStyles.unknown.solid}`}>
        {from}
        <h2 className="mt-2 text-5xl leading-tight font-black text-foreground">Check could not finish</h2>
        <p className="mt-4 text-2xl text-foreground">This says nothing about the risk. Do not sign until the check works.</p>
      </div>
    );
  }

  if (investigation.status === "running" || !investigation.verdict) {
    return (
      <div data-status="running" className="rounded-3xl border-2 border-line bg-panel p-8">
        {from}
        <h2 className="mt-2 flex items-center gap-4 text-5xl font-black">
          <span className="size-6 animate-pulse rounded-full bg-foreground" aria-hidden="true" />
          Checking…
        </h2>
        <p className="mt-3 text-2xl text-panel-muted">Please wait. Do not sign yet.</p>
      </div>
    );
  }

  const { verdict } = investigation;
  return (
    <div data-status="done" data-level={verdict.level} className={`rounded-3xl p-8 ${levelStyles[verdict.level].solid}`}>
      {from}
      <h2 className="mt-2 text-7xl leading-none font-black tracking-tight">{verdictHeadline(verdict)}</h2>
      <dl className="mt-8 grid gap-6">
        <div>
          <dt className="text-xl font-bold tracking-wide uppercase opacity-80">What is at stake</dt>
          <dd className="text-4xl leading-tight font-extrabold">{verdict.whatYouLose}</dd>
        </div>
        <div>
          <dt className="text-xl font-bold tracking-wide uppercase opacity-80">What to do next</dt>
          <dd className="text-4xl leading-tight font-extrabold">{nextStepText[verdict.nextStep]}</dd>
        </div>
      </dl>
    </div>
  );
}
