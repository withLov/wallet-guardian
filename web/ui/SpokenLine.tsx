export interface SpokenLineProps {
  line: string | null;
}

const NOT_FINISHED = "The check is not finished.";
const NO_KNOWN_RISKS = "No known risks found";

export function spokenText(line: string): string {
  if (/do not sign/i.test(line)) return line;
  return /\bsafe\b/i.test(line) ? NO_KNOWN_RISKS : line;
}

export function SpokenLine({ line }: SpokenLineProps) {
  if (line === null) {
    return (
      <section aria-label="Spoken line" className="rounded-3xl border-4 border-dashed border-unknown hatch-unknown p-8">
        <span className="rounded-full bg-foreground px-4 py-1.5 text-base font-bold tracking-wide text-background uppercase">
          Demo
        </span>
        <p className="mt-5 text-5xl leading-tight font-black">{NOT_FINISHED}</p>
      </section>
    );
  }

  return (
    <section aria-label="Spoken line" className="rounded-3xl border-2 border-line bg-panel p-8">
      <span className="rounded-full bg-foreground px-4 py-1.5 text-base font-bold tracking-wide text-background uppercase">
        Demo
      </span>
      <p className="mt-5 text-6xl leading-tight font-black">{spokenText(line)}</p>
    </section>
  );
}
