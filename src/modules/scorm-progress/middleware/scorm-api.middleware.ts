import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';

@Injectable()
export class ScormApiMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction) {
    // Set CORS headers for SCORM API
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader(
      'Access-Control-Allow-Methods',
      'GET, POST, PUT, DELETE, OPTIONS',
    );
    res.setHeader(
      'Access-Control-Allow-Headers',
      'Content-Type, Authorization, X-Requested-With',
    );
    res.setHeader('Access-Control-Allow-Credentials', 'true');

    // Handle preflight requests
    if (req.method === 'OPTIONS') {
      res.status(200).end();
      return;
    }

    // Set content type for SCORM API responses
    if (req.path.includes('/scorm-api')) {
      res.setHeader('Content-Type', 'text/plain; charset=utf-8');
    }

    // Add SCORM-specific headers
    res.setHeader('X-Scorm-Version', '1.2');
    res.setHeader('X-Scorm-Compliance', 'SCORM 1.2 and 2004');

    next();
  }
}
