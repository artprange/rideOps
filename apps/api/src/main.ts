import { ValidationPipe } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ConfigService } from '@nestjs/config';
import type { Environment } from './config/environment.js';
import cookieParser from 'cookie-parser';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.use(cookieParser());

  app.useGlobalPipes(
    new ValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
    }),
  );

  app.enableShutdownHooks();

  const config = app.get<ConfigService<Environment>>(ConfigService);
  app.enableCors({
    origin: config.getOrThrow('WEB_ORIGIN', { infer: true }),
    credentials: true,
    allowedHeaders: ['Content-Type', 'X-RideOps-Request'],
    methods: ['GET', 'POST', 'PATCH', 'DELETE', 'OPTIONS'],
  });

  await app.listen(config.getOrThrow('PORT', { infer: true }));
}

await bootstrap();
