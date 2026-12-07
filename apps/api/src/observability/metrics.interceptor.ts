import { CallHandler, ExecutionContext, Injectable, NestInterceptor } from '@nestjs/common';
import type { Request, Response } from 'express';
import { Observable, finalize } from 'rxjs';
import { MetricsService } from './metrics.service';

@Injectable()
export class MetricsInterceptor implements NestInterceptor {
  constructor(private readonly metrics: MetricsService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();
    const http = context.switchToHttp();
    const request = http.getRequest<Request & { route?: { path?: string } }>();
    const response = http.getResponse<Response>();
    const startedAt = performance.now();
    return next.handle().pipe(finalize(() => {
      const route = request.route?.path ? `${request.baseUrl}${request.route.path}` : '/unmatched';
      this.metrics.recordHttp(request.method, route, response.statusCode, performance.now() - startedAt);
    }));
  }
}
