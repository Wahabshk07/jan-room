import type { Response } from 'express';
import { RequestContextMiddleware } from './request-context.middleware';

describe('RequestContextMiddleware', () => {
  it('reuses a safe inbound x-request-id and echoes it on the response', () => {
    const middleware = new RequestContextMiddleware();
    const headers: Record<string, string> = {};
    const req = {
      header: (name: string) => (name === 'x-request-id' ? 'req-abc-123' : undefined),
      method: 'GET',
      path: '/api/v1/health',
      baseUrl: '',
    } as never;
    const res = {
      setHeader: (name: string, value: string) => {
        headers[name] = value;
      },
      on: (_event: string, _listener: () => void) => res,
      statusCode: 200,
    } as unknown as Response;
    let nextCalled = false;

    middleware.use(req, res, () => {
      nextCalled = true;
    });

    expect(nextCalled).toBe(true);
    expect((req as { requestId?: string }).requestId).toBe('req-abc-123');
    expect(headers['x-request-id']).toBe('req-abc-123');
  });

  it('rejects unsafe inbound request ids', () => {
    const middleware = new RequestContextMiddleware();
    const headers: Record<string, string> = {};
    const req = {
      header: () => 'bad id with spaces',
      method: 'GET',
      path: '/api/v1/health',
      baseUrl: '',
    } as never;
    const res = {
      setHeader: (name: string, value: string) => {
        headers[name] = value;
      },
      on: () => res,
      statusCode: 200,
    } as unknown as Response;

    middleware.use(req, res, () => undefined);

    expect((req as { requestId?: string }).requestId).toEqual(expect.any(String));
    expect((req as { requestId?: string }).requestId).not.toBe('bad id with spaces');
    expect(headers['x-request-id']).toBe((req as { requestId?: string }).requestId);
  });
});
