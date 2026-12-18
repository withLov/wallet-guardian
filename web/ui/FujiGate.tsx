export interface FujiGateProps {
  onFuji: boolean;
  onSwitch: () => void;
}

export function FujiGate({ onFuji, onSwitch }: FujiGateProps) {
  return (
    <section aria-label="Fuji network" className="rounded-3xl border-2 border-line bg-panel p-6">
      <span className="rounded-full bg-foreground px-4 py-1.5 text-base font-bold tracking-wide text-background uppercase">
        Demo
      </span>
      {onFuji ? (
        <p className="mt-5 text-3xl font-extrabold">Fuji test network</p>
      ) : (
        <>
          <p className="mt-5 text-4xl leading-tight font-extrabold">Switch the test wallet to Fuji</p>
          <button
            type="button"
            onClick={onSwitch}
            className="mt-5 w-full rounded-2xl bg-foreground px-6 py-5 text-3xl font-extrabold text-background transition hover:opacity-90"
          >
            Switch to Fuji
          </button>
        </>
      )}
    </section>
  );
}
