// One HTTP GET with a shared deadline. Tests pass their own get and never call the network.

export interface HttpResponse {
  ok: boolean;
  status: number;
  json: () => Promise<unknown>;
}

export type HttpGet = (url: string, signal: AbortSignal) => Promise<HttpResponse>;
export type HttpPost = (
  url: string,
  body: unknown,
  signal: AbortSignal,
  headers?: Record<string, string>,
) => Promise<HttpResponse>;

export interface Net {
  get: HttpGet;
  post?: HttpPost;
}

export const CHECK_TIMEOUT_MS = 5_000;

export function liveNet(): Net {
  return {
    get: async (url, signal) => {
      const response = await fetch(url, { signal });
      return {
        ok: response.ok,
        status: response.status,
        json: () => response.json() as Promise<unknown>,
      };
    },
    post: async (url, body, signal, headers) => {
      const response = await fetch(url, {
        method: "POST",
        headers: { "content-type": "application/json", ...headers },
        body: JSON.stringify(body),
        signal,
      });
      return {
        ok: response.ok,
        status: response.status,
        json: () => response.json() as Promise<unknown>,
      };
    },
  };
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}
