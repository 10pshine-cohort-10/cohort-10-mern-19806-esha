import { ApiError, request } from '../api/http';
import { mockFetch } from './setup/mockFetch';

describe('request', () => {
  it('sends JSON with the login cookie and returns the body', async () => {
    const fetchMock = mockFetch(() => ({ status: 200, body: { ok: true } }));
    await expect(request('POST', '/notes', { title: 'x' })).resolves.toEqual({ ok: true });
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe('/api/notes');
    expect(init).toMatchObject({ method: 'POST', credentials: 'include', body: '{"title":"x"}' });
  });

  it('returns nothing for 204', async () => {
    mockFetch(() => ({ status: 204 }));
    await expect(request('DELETE', '/notes/1')).resolves.toBeUndefined();
  });

  it('turns an API error into an ApiError with the server message', async () => {
    mockFetch(() => ({ status: 409, body: { error: { code: 'EMAIL_TAKEN', message: 'Taken' } } }));
    await expect(request('POST', '/auth/signup', {})).rejects.toMatchObject({ status: 409, code: 'EMAIL_TAKEN', message: 'Taken' });
  });

  it('explains when the server cannot be reached', async () => {
    mockFetch(() => ({ status: 502 }));
    await expect(request('GET', '/notes')).rejects.toMatchObject({ code: 'NETWORK_ERROR' });
    globalThis.fetch = jest.fn().mockRejectedValue(new TypeError('offline')) as unknown as typeof fetch;
    const err = (await request('GET', '/notes').catch((e: unknown) => e)) as ApiError;
    expect(err).toBeInstanceOf(ApiError);
    expect(err.message).toMatch(/Cannot reach the server/);
  });
});
