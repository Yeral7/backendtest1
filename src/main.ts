import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: false,
      forbidNonWhitelisted: false,
    }),
  );
  // Prefix all routes with /api/v1 so endpoints become e.g. /api/v1/auth/login
  app.setGlobalPrefix('api/v1');
  // Allow frontend to call the API from any origin during local dev/testing
  app.enableCors({
    origin: true, // Allow all origins for local network testing
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization'],
  });
  // Listen on all network interfaces (0.0.0.0) for local network access
  await app.listen(process.env.PORT ?? 3000, '0.0.0.0');
}
bootstrap();