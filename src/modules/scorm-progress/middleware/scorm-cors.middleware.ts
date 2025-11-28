import { Injectable, NestMiddleware, Logger } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

/**
 * SCORM CORS Middleware
 *
 * Handles CORS headers for SCORM content delivery.
 * SCORM content may be served from different domains (e.g., CDN, DigitalOcean Spaces)
 * and needs proper CORS configuration to communicate with the LMS API.
 */
@Injectable()
export class ScormCorsMiddleware implements NestMiddleware {
  private readonly logger = new Logger(ScormCorsMiddleware.name);

  use(req: Request, res: Response, next: NextFunction) {
    // Set CORS headers for SCORM API
    const origin = req.headers.origin || '*';

    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader(
      'Access-Control-Allow-Methods',
      'GET, POST, PUT, DELETE, OPTIONS, HEAD',
    );
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-Requested-With, Accept, Origin, Access-Control-Request-Method, Access-Control-Request-Headers',
    );
    res.setHeader(
      'Access-Control-Expose-Headers',
      'Content-Length, Content-Type, X-Request-Id',
    );
    res.setHeader('Access-Control-Max-Age', '86400'); // 24 hours

    // Handle preflight requests
    if (req.method === 'OPTIONS') {
      this.logger.debug(
        `CORS preflight request from origin: ${origin} for path: ${req.path}`,
      );
      return res.status(204).send();
    }

    // Log SCORM API requests
    if (
      req.path.includes('/scorm-api') ||
      req.path.includes('/scorm-launcher')
    ) {
      this.logger.debug(
        `SCORM request: ${req.method} ${req.path} from origin: ${origin}`,
      );
    }

    next();
  }
}

/**
 * Apply SCORM CORS middleware to specific routes
 */
export function applyScormCorsMiddleware(routes: string[]): {
  middleware: typeof ScormCorsMiddleware;
  routes: string[];
} {
  return {
    middleware: ScormCorsMiddleware,
    routes,
  };
}
