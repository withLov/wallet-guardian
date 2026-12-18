import type { ReactNode } from "react";

export function PageFrame(props: {
  sample: boolean;
  claim: ReactNode;
  guardian: ReactNode;
  approvals: ReactNode;
  wallet?: ReactNode;
}) {
  return (
    <main className="min-h-screen bg-background text-xl text-foreground">
      {props.sample ? (
        <p className="border-b px-8 py-3" data-sample="true">
          Sample data. Not a live investigation.
        </p>
      ) : null}
      <div className="grid md:grid-cols-2">
        <section data-slot="claim" className="min-h-screen border-b md:border-r md:border-b-0">
          {props.claim}
        </section>
        <section className="flex flex-col">
          {props.wallet ? (
            <div data-slot="wallet" className="border-b p-8">
              {props.wallet}
            </div>
          ) : null}
          <div data-slot="guardian" className="flex-1 p-8">
            {props.guardian}
          </div>
          <div data-slot="approvals" className="border-t p-8">
            {props.approvals}
          </div>
        </section>
      </div>
    </main>
  );
}
