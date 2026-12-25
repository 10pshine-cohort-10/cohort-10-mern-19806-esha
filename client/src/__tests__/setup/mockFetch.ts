type Handler = (url: string, init?: RequestInit) => { status: number; body?: unknown };

/** Replaces fetch with a fake API so components can be tested without a server. */
export function mockFetch(handler: Handler): jest.Mock {
  const fn = jest.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
    const { status, body } = handler(String(input), init);
    return {
      ok: status >= 200 && status < 300,
      status,
      json: async () => body,
    } as Response;
  });
  globalThis.fetch = fn as unknown as typeof fetch;
  return fn;
}
