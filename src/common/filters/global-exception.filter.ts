import {
  ExceptionFilter,
  Catch,
  ArgumentsHost,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import { Request, Response } from 'express';

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger('Exception');

  catch(exception: any, host: ArgumentsHost) {
    const ctx = host.switchToHttp();
    const response = ctx.getResponse<Response>();
    const request = ctx.getRequest<Request>();

    const status =
      exception instanceof HttpException
        ? exception.getStatus()
        : HttpStatus.INTERNAL_SERVER_ERROR;

    const message =
      exception instanceof HttpException
        ? exception.getResponse()
        : 'Something went wrong. Please try again.';

    const finalMessage =
      typeof message === 'string'
        ? message
        : (message as any)?.message || 'Something went wrong. Please try again.';

    // Skip logging for Phoenix LiveView WebSocket connection attempts
    // These are expected requests from frontend frameworks that don't need WebSocket support
    const isPhoenixWebSocketRequest =
      request.url?.includes('/live/websocket') ||
      request.url?.includes('/phoenix/live_reload/socket/websocket');

    if (isPhoenixWebSocketRequest && status === HttpStatus.NOT_FOUND) {
      // Return a simple 404 response without logging
      return response.status(HttpStatus.NOT_FOUND).json({
        code: HttpStatus.NOT_FOUND,
        status: 'error',
        message: 'WebSocket endpoint not available',
        data: null,
      });
    }

    // 🔥 Log to file (will go to logs/error.log)
    const log = {
      timestamp: new Date().toISOString(),
      method: request.method,
      url: request.url,
      user: 'Guest',
      statusCode: status,
      request: {
        body: request.body,
        query: request.query,
        params: request.params,
      },
      error: {
        message: finalMessage,
        stack: exception?.stack,
      },
    };

    this.logger.error(JSON.stringify(log));

    response.status(status).json({
      code: status,
      status: 'error',
      message: finalMessage,
      data: null,
    });
  }
}
