import type { ReactNode } from "react";

export interface ClaimPageProps {
  siteName: string;
  amount: number;
  tokenSymbol: string;
  /** True after the button was pressed, while the check or the wallet request is open. */
  claiming: boolean;
  onClaim: () => void;
  /** Optional strip above the page content, used by TrickPage. */
  banner: ReactNode;
}

export function ClaimPage({ siteName, amount, tokenSymbol, claiming, onClaim, banner }: ClaimPageProps) {
  return (
    <div className="relative flex min-h-full flex-col bg-lure text-lure-foreground">
      {banner}
      <span className="absolute right-5 bottom-5 rounded-full bg-lure-foreground px-4 py-1.5 text-base font-bold tracking-wide text-lure uppercase">
        Demo
      </span>

      <header className="flex items-center gap-3 px-10 pt-8">
        <span className="size-9 rounded-full bg-lure-accent" aria-hidden="true" />
        <span className="text-2xl font-bold">{siteName}</span>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-10 py-12 text-center">
        <div
          aria-hidden="true"
          className="flex size-40 items-center justify-center rounded-full bg-lure-coin text-6xl font-black shadow-xl ring-8 ring-lure-coin/40"
        >
          {tokenSymbol.slice(0, 1)}
        </div>
        <p className="mt-10 text-2xl font-semibold text-lure-muted">Your wallet is eligible</p>
        <h1 className="mt-3 text-7xl leading-none font-black tracking-tight">
          Claim {amount} {tokenSymbol}
        </h1>
        <p className="mt-6 text-2xl text-lure-muted">Free airdrop. Offer ends in 09:59.</p>
        <button
          type="button"
          onClick={onClaim}
          disabled={claiming}
          className="mt-12 w-full max-w-md rounded-2xl bg-lure-accent px-10 py-7 text-4xl font-black text-lure-accent-foreground shadow-xl transition hover:brightness-110 disabled:opacity-70"
        >
          {claiming ? "Check your wallet…" : "Claim"}
        </button>
      </main>
    </div>
  );
}
