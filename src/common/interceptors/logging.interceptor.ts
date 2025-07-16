import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
  Logger,
} from '@nestjs/common';
import { Observable, tap } from 'rxjs';
import { Request, Response } from 'express';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const req = context.switchToHttp().getRequest<Request>();
    const res = context.switchToHttp().getResponse<Response>();
    const user = 'Guest';

    const { method, originalUrl } = req;
    const payload = {
      body: req.body,
      query: req.query,
      params: req.params,
    };

    const start = Date.now();

    return next.handle().pipe(
      tap((data) => {
        const duration = Date.now() - start;

        const log = {
          timestamp: new Date().toISOString(),
          method,
          url: originalUrl,
          user,
          statusCode: res.statusCode,
          durationMs: duration,
          request: payload,
          response: data,
        };

        this.logger.log(JSON.stringify(log));
      }),
    );
  }
}
