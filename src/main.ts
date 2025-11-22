import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  // app.useGlobalPipes(
  //   new ValidationPipe({
  //     whitelist: false,
  //     forbidNonWhitelisted: false,
  //   }),
  // );
  // Prefix all routes with /api/v1 so endpoints become e.g. /api/v1/auth/login
  //app.setGlobalPrefix('api/v1');
  // Allow the Next.js frontend to call the API from a different origin during local dev
  // app.enableCors({
  //   origin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:3000',
  //   credentials: true,
  //   methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  //   allowedHeaders: ['Content-Type', 'Authorization'],
  // });
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
 