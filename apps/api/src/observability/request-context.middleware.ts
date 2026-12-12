import { Injectable, Logger, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

type RequestWithId = Request & {
  requestId?: string;
  route?: { path?: string };
};

function resolveRequestId(headerValue: string | undefined) {
  if (!headerValue) return randomUUID();
  const trimmed = headerValue.trim();
  if (!trimmed || trimmed.length > 128 || /[^\w\-.:]/.test(trimmed)) return randomUUID();
  return trimmed;
}

@Injectable()
export class RequestContextMiddleware implements NestMiddleware {
  private readonly logger = new Logger('HTTP');

  use(req: RequestWithId, res: Response, next: NextFunction) {
    const requestId = resolveRequestId(req.header('x-request-id') ?? undefined);
    req.requestId = requestId;
    res.setHeader('x-request-id', requestId);
    const startedAt = Date.now();
    res.on('finish', () => {
      const route = req.route?.path ? `${req.baseUrl}${req.route.path}` : req.path;
      this.logger.log(JSON.stringify({
        requestId,
        method: req.method,
        path: route,
        statusCode: res.statusCode,
        durationMs: Date.now() - startedAt,
      }));
    });
    next();
  }
}
