// One Fuji balance read. The caller passes post, so a test never opens the network.
import { CHECK_TIMEOUT_MS, isRecord, type HttpPost } from "./http.ts";

const FUJI_RPC = "https://api.avax-test.network/ext/bc/C/rpc";

/** Wei on Fuji, or null when the node does not answer. Never throws. */
export async function readAvaxBalance(address: string, post: HttpPost): Promise<bigint | null> {
  try {
    const response = await post(
      FUJI_RPC,
      { jsonrpc: "2.0", id: 1, method: "eth_getBalance", params: [address, "latest"] },
      AbortSignal.timeout(CHECK_TIMEOUT_MS),
    );
    if (!response.ok) return null;
    const body: unknown = await response.json();
    if (!isRecord(body) || typeof body.result !== "string" || !/^0x[\da-fA-F]+$/.test(body.result)) return null;
    return BigInt(body.result);
  } catch {
    return null;
  }
}
