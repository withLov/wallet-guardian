import { createHttpClient, type FetchLike, type GuardianClient } from "./api.ts";
import { createSampleClient } from "./sample.ts";

/** Sample data until the page is opened with ?api=live. ?page=trick shows the trick slot. */
export function createClient(options?: { live?: boolean; fetchImpl?: FetchLike }): {
  client: GuardianClient;
  sample: boolean;
} {
  if (options?.live) {
    return { client: createHttpClient(options.fetchImpl ?? fetch), sample: false };
  }
  return { client: createSampleClient(), sample: true };
}
