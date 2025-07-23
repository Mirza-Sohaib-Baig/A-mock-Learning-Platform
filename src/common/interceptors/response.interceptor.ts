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
        let message = 'Request successful';

        // Set appropriate status code and message based on HTTP method
        switch (method) {
          case 'POST':
            code = 201;
            message = 'Resource created successfully';
            break;
          case 'PUT':
          case 'PATCH':
            code = 200;
            message = 'Resource updated successfully';
            break;
          case 'DELETE':
            code = 200;
            message = 'Resource deleted successfully';
            break;
          default:
            code = 200;
            message = 'Request successful';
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
