import { ProviderRequestError, fetchProviderJson } from './provider-http';

describe('fetchProviderJson', () => {
  afterEach(() => jest.restoreAllMocks());

  it('normalizes quota responses without retrying', async () => {
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: false, status: 429,
    } as Response);
    await expect(fetchProviderJson('Audius', 'https://provider.test')).rejects.toMatchObject({
      provider: 'Audius', code: 'RATE_LIMITED', status: 429,
    } satisfies Partial<ProviderRequestError>);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('retries a transient server error once', async () => {
    const fetchMock = jest.spyOn(global, 'fetch')
      .mockResolvedValueOnce({ ok: false, status: 503 } as Response)
      .mockResolvedValueOnce({ ok: true, json: async () => ({ data: [] }) } as Response);
    await expect(fetchProviderJson('YouTube', 'https://provider.test')).resolves.toEqual({ data: [] });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it('does not retry authentication failures', async () => {
    const fetchMock = jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: false, status: 401,
    } as Response);
    await expect(fetchProviderJson('Spotify', 'https://provider.test')).rejects.toMatchObject({
      code: 'AUTH_FAILED', status: 401,
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('reports malformed JSON as an invalid provider response', async () => {
    jest.spyOn(global, 'fetch').mockResolvedValue({
      ok: true, status: 200, json: async () => { throw new SyntaxError('bad json'); },
    } as unknown as Response);
    await expect(fetchProviderJson('Audius', 'https://provider.test')).rejects.toMatchObject({
      code: 'INVALID_RESPONSE',
    });
  });

  it('retries transient network errors only within the bounded attempt count', async () => {
    const fetchMock = jest.spyOn(global, 'fetch')
      .mockRejectedValueOnce(new Error('network'))
      .mockRejectedValueOnce(new Error('network'));
    await expect(fetchProviderJson('YouTube', 'https://provider.test')).rejects.toMatchObject({
      code: 'UNAVAILABLE',
    });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });
});
