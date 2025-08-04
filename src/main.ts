import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { GlobalExceptionFilter } from './common/filters/global-exception.filter';
import { JwtAuthGuard } from './common/guards/jwt-auth.guard';
import { Reflector } from '@nestjs/core';
import { LoggingInterceptor } from './common/interceptors/logging.interceptor';
import { WinstonModule } from 'nest-winston';
import * as winston from 'winston';
import { ValidationPipe } from '@nestjs/common';
import * as express from 'express';
import { json } from 'body-parser';
import { BadRequestException } from '@nestjs/common';

async function bootstrap() {

  // const app = await NestFactory.create(AppModule);

  const app = await NestFactory.create(AppModule, 
    process.env.NODE_ENV !== 'development' 
      ? {
          logger: WinstonModule.createLogger({
            transports: [
              new winston.transports.File({
                filename: 'logs/error.log',
                level: 'error',
                format: winston.format.combine(
                  winston.format.timestamp(),
                  winston.format.json()
                ),
              }),
              new winston.transports.File({
                filename: 'logs/combined.log',
                format: winston.format.combine(
                  winston.format.timestamp(),
                  winston.format.json()
                ),
              }),
            ],
          }),
        }
      : {}
  );

  // Increase body parser limit for file uploads
  app.use(express.json({ limit: '10mb' }));
  app.use(express.urlencoded({ limit: '10mb', extended: true }));

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true, // strip unallowed properties
      forbidNonWhitelisted: true, // throw error on unallowed props
      transform: true, // transform payloads to DTO instances
    }),
  );

  app.use(
    json({
      verify: (req, res, buf, encoding) => {
        try {
          JSON.parse(buf.toString(encoding as BufferEncoding));
        } catch (err) {
          throw new BadRequestException('Invalid JSON format');
        }
      },
    }),
  );

  const reflector = app.get(Reflector);
  app.setGlobalPrefix('api');
  app.useGlobalInterceptors(new ResponseInterceptor());
  // app.useGlobalFilters(new GlobalExceptionFilter());
  app.useGlobalGuards(new JwtAuthGuard(reflector));
  app.useGlobalInterceptors(new LoggingInterceptor());
  app.enableCors();
  // ({
  //   origin: process.env.CORS_ORIGIN || '*',
  // });

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();