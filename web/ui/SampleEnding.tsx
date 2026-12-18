export function SampleEnding({ onPlay }: { onPlay: () => void }) {
  return (
    <button
      type="button"
      onClick={onPlay}
      className="w-full rounded-2xl bg-foreground px-6 py-5 text-3xl font-extrabold text-background transition hover:opacity-90"
    >
      Show the sample ending
    </button>
  );
}
