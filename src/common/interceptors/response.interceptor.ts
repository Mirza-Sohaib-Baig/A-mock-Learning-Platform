// src/common/interceptors/response.interceptor.ts
import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { map } from 'rxjs/operators';
import { Observable } from 'rxjs';

@Injectable()
export class ResponseInterceptor<T> implements NestInterceptor<T, any> {
  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    const request = context.switchToHttp().getRequest();
    const method = request.method;

    return next.handle().pipe(
      map((data) => {
        let code = 200;
        let message = 'Success';

        // Set appropriate status code and message based on HTTP method
        switch (method) {
          case 'POST':
            code = 201;
            message = 'Success';
            break;
          case 'PUT':
          case 'PATCH':
            code = 200;
            message = 'Success';
            break;
          case 'DELETE':
            code = 200;
            message = 'Success';
            break;
          case 'GET':
            code = 200;
            // Try to infer a more specific message from the route
            const url = request.url || '';
            if (url.includes('/users') && !url.includes('/users/')) {
              message = 'Users retrieved successfully';
            } else {
              message = 'Success';
            }
            break;
          default:
            code = 200;
            message = 'Success';
        }

        return {
          code,
          status: 'success',
          message,
          data,
        };
      }),
    );
  }
}
