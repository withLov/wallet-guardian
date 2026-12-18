import type { Beat } from "../beats.ts";

const earlier: Record<Exclude<Beat, 5>, string> = {
  1: "The claim page is up.",
  2: "Checks are still running.",
  3: "The answer is do not sign.",
  4: "An old approval is on screen.",
};

export function beatLine(beat: Beat, sample: boolean): string {
  if (beat === 5) {
    return sample ? "Sample ending. Nothing was signed on a chain." : "Revoked after the chain confirmed it.";
  }
  return earlier[beat];
}

export function BeatStrip({ beat, sample }: { beat: Beat; sample: boolean }) {
  return (
    <section aria-label="Rehearsal beat" className="rounded-3xl border-2 border-line bg-panel p-6">
      <span className="rounded-full bg-foreground px-4 py-1.5 text-base font-bold tracking-wide text-background uppercase">
        Demo
      </span>
      <p className="mt-5 text-3xl font-extrabold">Beat {beat} of 5</p>
      <p className="mt-3 text-2xl leading-snug">{beatLine(beat, sample)}</p>
    </section>
  );
}
