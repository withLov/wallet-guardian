export interface SigningSheetProps {
  open: boolean;
  kind: "claim" | "revoke";
  onClose: () => void;
}

const copy = {
  claim: "MetaMask is open. Read it before you sign.",
  revoke: "MetaMask is open. This sets the allowance to zero.",
} as const;

export function SigningSheet({ open, kind, onClose }: SigningSheetProps) {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-background/80 p-8">
      <section
        role="dialog"
        aria-modal="true"
        aria-label="Wallet request"
        className="w-full max-w-4xl rounded-3xl border-2 border-line bg-panel p-10"
      >
        <span className="rounded-full bg-foreground px-4 py-1.5 text-base font-bold tracking-wide text-background uppercase">
          Demo
        </span>
        <h2 className="mt-6 text-6xl leading-tight font-black">{copy[kind]}</h2>
        <p className="mt-6 text-3xl leading-snug">This page does not sign. You sign in the wallet.</p>
        <button
          type="button"
          onClick={onClose}
          className="mt-8 w-full rounded-2xl bg-foreground px-6 py-5 text-3xl font-extrabold text-background transition hover:opacity-90"
        >
          Close
        </button>
      </section>
    </div>
  );
}
