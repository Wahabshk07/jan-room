export type ProviderErrorCode =
  | 'RATE_LIMITED'
  | 'UNAVAILABLE'
  | 'AUTH_FAILED'
  | 'INVALID_RESPONSE'
  | 'REQUEST_FAILED';

export class ProviderRequestError extends Error {
  constructor(
    readonly provider: string,
    readonly code: ProviderErrorCode,
    readonly status?: number,
  ) {
    super(`${provider} provider request failed (${code})`);
    this.name = 'ProviderRequestError';
  }
}

const RETRYABLE_STATUS = new Set([500, 502, 503, 504]);
const REQUEST_TIMEOUT_MS = 5_000;
const MAX_ATTEMPTS = 2;

function errorCode(status: number): ProviderErrorCode {
  if (status === 401 || status === 403) return 'AUTH_FAILED';
  if (status === 429) return 'RATE_LIMITED';
  if (status >= 500) return 'UNAVAILABLE';
  return 'REQUEST_FAILED';
}

/**
 * Provider requests are bounded and return normalized, credential-safe errors.
 * Only transient network/5xx failures are retried; quota and client errors are not.
 */
export async function fetchProviderJson<T>(
  provider: string,
  input: string | URL,
  init: Omit<Parameters<typeof fetch>[1], 'signal'> = {},
  timeoutMs = REQUEST_TIMEOUT_MS,
): Promise<T> {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    let response: Response;
    try {
      response = await fetch(input, {
        ...init,
        signal: AbortSignal.timeout(timeoutMs),
      });
    } catch {
      if (attempt < MAX_ATTEMPTS) continue;
      throw new ProviderRequestError(provider, 'UNAVAILABLE');
    }

    if (!response.ok) {
      const code = errorCode(response.status);
      if (RETRYABLE_STATUS.has(response.status) && attempt < MAX_ATTEMPTS) continue;
      throw new ProviderRequestError(provider, code, response.status);
    }

    try {
      return await response.json() as T;
    } catch {
      throw new ProviderRequestError(provider, 'INVALID_RESPONSE', response.status);
    }
  }

  throw new ProviderRequestError(provider, 'UNAVAILABLE');
}
