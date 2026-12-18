import type { WalletPhase } from "./wallet.ts";

export function WalletBar({
  phase,
  onConnect,
  onSwitch,
}: {
  phase: WalletPhase;
  onConnect: () => void;
  onSwitch: () => void;
}) {
  return (
    <section aria-label="Test wallet" className="border p-6">
      <p className="text-lg">Demo</p>
      {phase.phase === "missing" ? (
        <p className="mt-4 text-3xl">No test wallet in this browser.</p>
      ) : null}
      {phase.phase === "disconnected" ? (
        <button type="button" className="mt-4 w-full border px-6 py-4 text-3xl" onClick={onConnect}>
          Connect the test wallet
        </button>
      ) : null}
      {phase.phase === "wrong-network" ? (
        <div className="mt-4">
          <p className="text-3xl">Switch the test wallet to Fuji</p>
          <p className="mt-3 font-mono text-2xl break-all">{phase.account}</p>
          <button type="button" className="mt-4 w-full border px-6 py-4 text-3xl" onClick={onSwitch}>
            Switch to Fuji
          </button>
        </div>
      ) : null}
      {phase.phase === "fuji" ? (
        <div className="mt-4">
          <p className="text-3xl">Fuji test wallet</p>
          <p className="mt-3 font-mono text-2xl break-all">{phase.account}</p>
        </div>
      ) : null}
    </section>
  );
}
