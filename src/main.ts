import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { Reflector } from '@nestjs/core';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { TimezoneInterceptor } from './common/interceptors/timezone.interceptor';
import { WinstonModule } from 'nest-winston';
import { join } from 'path';
import * as winston from 'winston';
import { ValidationPipe } from '@nestjs/common';
import * as express from 'express';
import { json } from 'body-parser';
import { BadRequestException } from '@nestjs/common';
import { ThrottlerGuard } from '@nestjs/throttler';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // const app = await NestFactory.create(AppModule,
  //   process.env.NODE_ENV !== 'development'
  //     ? {
  //         logger: WinstonModule.createLogger({
  //           transports: [
  //             new winston.transports.File({
  //               filename: 'logs/error.log',
  //               level: 'error',
  //               format: winston.format.combine(
  //                 winston.format.timestamp(),
  //                 winston.format.json()
  //               ),
  //             }),
  //             new winston.transports.File({
  //               filename: 'logs/combined.log',
  //               format: winston.format.combine(
  //                 winston.format.timestamp(),
  //                 winston.format.json()
  //               ),
  //             }),
  //           ],
  //         }),
  //       }
  //     : {}
  // );

  // Increase body parser limit for file uploads
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ limit: '10mb', extended: true }));

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // strip unallowed properties
      forbidNonWhitelisted: false, // Allow extra properties for multipart form data
      transform: true, // transform payloads to DTO instances
      transformOptions: {
        enableImplicitConversion: true, // Enable implicit conversion for multipart data
      },
    }),
  );

  // Configure body parser to handle both JSON and multipart/form-data
  app.use(
    json({
      verify: (req, res, buf, encoding) => {
        // Only verify JSON for non-multipart requests
        if (!req.headers['content-type']?.includes('multipart/form-data')) {
          try {
            JSON.parse(buf.toString(encoding as BufferEncoding));
          } catch (err) {
            throw new BadRequestException('Invalid JSON format');
          }
        }
      },
    }),
  );

  // Serve static files from uploads directory
  // This must be before the JWT auth guard to allow public access
  app.use(
    '/api/uploads',
    express.static(join(process.cwd(), 'uploads'), {
      setHeaders: (res, path) => {
        // Set proper headers for images (including banner images)
        if (
          path.endsWith('.jpg') ||
          path.endsWith('.jpeg')
        ) {
          res.setHeader('Content-Type', 'image/jpeg');
          res.setHeader('Cache-Control', 'public, max-age=31536000');
          res.setHeader('Access-Control-Allow-Origin', '*');
        } else if (path.endsWith('.png')) {
          res.setHeader('Content-Type', 'image/png');
          res.setHeader('Cache-Control', 'public, max-age=31536000');
          res.setHeader('Access-Control-Allow-Origin', '*');
        } else if (path.endsWith('.gif')) {
          res.setHeader('Content-Type', 'image/gif');
          res.setHeader('Cache-Control', 'public, max-age=31536000');
          res.setHeader('Access-Control-Allow-Origin', '*');
        } else if (path.endsWith('.webp')) {
          res.setHeader('Content-Type', 'image/webp');
          res.setHeader('Cache-Control', 'public, max-age=31536000');
          res.setHeader('Access-Control-Allow-Origin', '*');
        }
        // Set proper headers for documents
        if (
          path.endsWith('.pdf') ||
          path.endsWith('.doc') ||
          path.endsWith('.docx')
        ) {
          res.setHeader('Content-Type', 'application/octet-stream');
          res.setHeader('Content-Disposition', 'inline');
          res.setHeader('Cache-Control', 'public, max-age=31536000');
          res.setHeader('Access-Control-Allow-Origin', '*');
        }
      },
    }),
  );
  console.log(
    '📁 Static files configured for:',
    join(process.cwd(), 'uploads'),
  );

  const reflector = app.get(Reflector);
  app.setGlobalPrefix('api');
  app.useGlobalInterceptors(new ResponseInterceptor());
  app.useGlobalFilters(new GlobalExceptionFilter()); // Enabled: Consistent error handling
  app.useGlobalGuards(new JwtAuthGuard(reflector));
  app.useGlobalInterceptors(new LoggingInterceptor());
  // Register timezone interceptor - must be after other interceptors to convert dates in final response
  app.useGlobalInterceptors(app.get(TimezoneInterceptor));
  app.enableCors();
  // ({
  //   origin: process.env.CORS_ORIGIN || '*',
  // });

  const config = new DocumentBuilder()
    .setTitle('Nebula LMS')
    .setDescription('The Nebula LMS API description')
    .setVersion('1.0')
    .addTag('Nebula LMS')
    .addBearerAuth({
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      name: 'JWT',
      description: 'Enter JWT token',
      in: 'header',
    })
    .build();
  const documentFactory = () => SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, documentFactory);

  const port = process.env.PORT || process.env.VERCEL_PORT || 3000;
  await app.listen(port);
  console.log(`Application is running on: http://localhost:${port}`);
}
bootstrap();
