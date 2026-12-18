import type { Investigation, TxRequest } from "../shared/types.ts";
import type { GuardianClient } from "./api.ts";
import { pollUntilSettled, type Sleeper } from "./poll.ts";

/** Starts an investigation and publishes each poll. The published value is always the server's payload. */
export async function watchInvestigation(
  client: GuardianClient,
  tx: TxRequest,
  publish: (investigation: Investigation) => void,
  options?: { signal?: AbortSignal; sleep?: Sleeper },
): Promise<Investigation> {
  const started = await client.startInvestigation(tx);
  publish(started);
  return pollUntilSettled(started, (id) => client.getInvestigation(id), {
    signal: options?.signal,
    sleep: options?.sleep,
    onUpdate: publish,
  });
}
