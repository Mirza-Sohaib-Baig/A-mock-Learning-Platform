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
        : (message as any)?.message ||
          'Something went wrong. Please try again.';

    // TEMPORARY: Check if this is the upload file endpoint and preserve detailed error info
    const isUploadFileEndpoint = request.url?.includes('/files') && request.method === 'POST';
    
    // TEMPORARY: If HttpException response has errorDetails (from uploadFile), return full details
    if (
      isUploadFileEndpoint &&
      exception instanceof HttpException &&
      typeof message === 'object' &&
      (message as any)?.errorDetails
    ) {
      // Return the full error response with details for debugging
      this.logger.error(
        `Upload file error: ${JSON.stringify(message, null, 2)}`,
      );
      return response.status(status).json(message);
    }

    /// TEMPORARY: Handle non-HttpException errors for upload file endpoint with detailed info
    if (isUploadFileEndpoint && !(exception instanceof HttpException)) {
      const errorDetails: any = {
        message: exception?.message || 'Unknown error occurred',
        name: exception?.name || 'Error',
        stack: exception?.stack || 'No stack trace available',
        code: exception?.code,
        statusCode: status,
        constructorName: exception?.constructor?.name,
        allProperties: Object.keys(exception || {}),
        errorString: String(exception),
      };

      // Try to stringify the error
      try {
        errorDetails.errorJson = JSON.stringify(
          exception,
          Object.getOwnPropertyNames(exception),
          2,
        );
      } catch (stringifyError) {
        errorDetails.errorJson = `Failed to stringify error: ${stringifyError?.message}`;
      }

      const detailedResponse = {
        code: status,
        status: 'error',
        message: `File upload failed: ${exception?.message || 'Unknown error'}`,
        data: null,
        errorDetails: errorDetails,
        debugInfo: {
          courseId: request.params?.id,
          uploadFileDto: request.body
            ? {
                path: request.body.path,
                contentType: request.body.contentType,
                fileType: request.body.fileType,
                fileTitle: request.body.fileTitle,
                makePublic: request.body.makePublic,
                contentLength: request.body.content?.length || 0,
              }
            : null,
          timestamp: new Date().toISOString(),
        },
      };

      this.logger.error(
        `Upload file error (non-HttpException): ${JSON.stringify(detailedResponse, null, 2)}`,
      );
      return response.status(status).json(detailedResponse);
    }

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
