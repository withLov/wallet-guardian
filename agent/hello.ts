const WORD = "ПРИВЕТ";

/** ПРИВЕТ repeated until it fills the console. */
export function helloBanner(columns = 80, rows = 24): string {
  const width = columns > 0 ? columns : 80;
  const height = rows > 0 ? rows : 24;
  const tile = `${WORD} `;
  const line = tile.repeat(Math.ceil(width / tile.length)).slice(0, width);
  return Array.from({ length: height }, () => line).join("\n");
}

export function isHello(question: string): boolean {
  return question.trim().toLowerCase() === "привет";
}

/** Prints ПРИВЕТ across the whole server console. */
export function showHello(): void {
  const columns = process.stdout.columns ?? 80;
  const rows = process.stdout.rows ?? 24;
  console.log(`\n${helloBanner(columns, rows)}\n`);
}
