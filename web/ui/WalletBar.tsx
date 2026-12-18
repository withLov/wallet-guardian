export interface WalletBarProps {
  account: string | null;
  onConnect: () => void;
}

export function WalletBar({ account, onConnect }: WalletBarProps) {
  return (
    <section aria-label="Test wallet" className="rounded-3xl border-2 border-line bg-panel p-6">
      <span className="rounded-full bg-foreground px-4 py-1.5 text-base font-bold tracking-wide text-background uppercase">
        Demo
      </span>
      {account === null ? (
        <button
          type="button"
          onClick={onConnect}
          className="mt-5 w-full rounded-2xl bg-foreground px-6 py-5 text-3xl font-extrabold text-background transition hover:opacity-90"
        >
          Connect the test wallet
        </button>
      ) : (
        <div className="mt-5">
          <p className="text-3xl font-extrabold">Fuji test wallet</p>
          <p className="mt-3 font-mono text-2xl leading-snug break-all">{account}</p>
        </div>
      )}
    </section>
  );
}
