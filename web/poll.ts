import type { Investigation } from "../shared/types.ts";

export const POLL_MS = 500;

export type Sleeper = (ms: number, signal?: AbortSignal) => Promise<void>;

export function sleep(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("The poll was stopped", "AbortError"));
      return;
    }
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("The poll was stopped", "AbortError"));
    };
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

export function isAbortError(error: unknown): boolean {
  return error instanceof DOMException && error.name === "AbortError";
}

/**
 * Reads an investigation every 500 ms until it leaves `running`.
 * A failed read throws. This function does not invent a verdict.
 */
export async function pollUntilSettled(
  current: Investigation,
  getInvestigation: (id: string) => Promise<Investigation>,
  options?: {
    intervalMs?: number;
    signal?: AbortSignal;
    onUpdate?: (investigation: Investigation) => void;
    sleep?: Sleeper;
  },
): Promise<Investigation> {
  const intervalMs = options?.intervalMs ?? POLL_MS;
  const wait = options?.sleep ?? sleep;
  let latest = current;
  while (latest.status === "running") {
    if (options?.signal?.aborted) throw new DOMException("The poll was stopped", "AbortError");
    await wait(intervalMs, options?.signal);
    latest = await getInvestigation(latest.id);
    options?.onUpdate?.(latest);
  }
  return latest;
}
