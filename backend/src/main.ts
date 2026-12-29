import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module.js';
import { ValidationPipe } from '@nestjs/common';

import type { Request, Response } from 'express';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  app.setGlobalPrefix('api');
  app.enableCors({
    origin: [
      'http://localhost:4200',
      'http://localhost:5500',
      'http://127.0.0.1:5500',
    ],
  });

  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
    }),
  );

  // Graceful shutdown endpoint: POST /api/shutdown
  const httpAdapter = app.getHttpAdapter();
  httpAdapter.post('/api/shutdown', (_req: Request, res: Response) => {
    res.status(200).json({ message: 'NestJS server shutting down...' });
    setTimeout(() => {
      void app.close().then(() => process.exit(0));
    }, 200);
  });


  await app.listen(process.env.PORT ?? 3000);
}
await bootstrap();
