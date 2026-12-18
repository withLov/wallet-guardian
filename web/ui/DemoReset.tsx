export interface DemoResetProps {
  busy: boolean;
  onReset: () => void;
}

export function DemoReset({ busy, onReset }: DemoResetProps) {
  return (
    <section aria-label="Demo reset" className="rounded-3xl border-2 border-line bg-panel p-6">
      <span className="rounded-full bg-foreground px-4 py-1.5 text-base font-bold tracking-wide text-background uppercase">
        Demo
      </span>
      <button
        type="button"
        disabled={busy}
        onClick={() => {
          if (!busy) onReset();
        }}
        className="mt-5 w-full rounded-2xl bg-foreground px-6 py-5 text-3xl font-extrabold text-background transition hover:opacity-90 disabled:animate-pulse disabled:bg-panel-raised disabled:text-foreground"
      >
        {busy ? "Waiting for the wallet" : "Sign the old approval again"}
      </button>
      <p className="mt-4 text-2xl leading-snug">Rehearsal reset. The wallet asks you to sign. This page does not sign.</p>
    </section>
  );
}
