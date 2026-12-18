import { createHttpClient, type FetchLike, type GuardianClient } from "./api.ts";
import { createSampleClient } from "./sample.ts";

export interface ClientChoice {
  client: GuardianClient;
  sample: boolean;
}

/**
 * `?api=live` uses the agent server. `?api=sample` replays the fixture.
 * With no flag, the page uses the server when it answers and the fixture when it does not.
 * `?page=trick` only changes the slot. It does not change this choice.
 */
export async function resolveClient(options?: { api?: string | null; fetchImpl?: FetchLike }): Promise<ClientChoice> {
  const fetchImpl = options?.fetchImpl ?? fetch;
  if (options?.api === "sample") return { client: createSampleClient(), sample: true };
  if (options?.api === "live" || (await agentIsUp(fetchImpl))) {
    return { client: createHttpClient(fetchImpl), sample: false };
  }
  return { client: createSampleClient(), sample: true };
}

/** Any HTTP answer counts. A network failure keeps the page on sample data. */
export async function agentIsUp(fetchImpl: FetchLike): Promise<boolean> {
  try {
    await fetchImpl("/api/investigations/latest", {
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(800),
    });
    return true;
  } catch {
    return false;
  }
}
