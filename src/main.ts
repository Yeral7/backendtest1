// src/main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import type { VercelRequest, VercelResponse } from '@vercel/node';
import { Express } from 'express';

let cachedServer: Express;

async function bootstrap() {
  if (!cachedServer) {
    const app = await NestFactory.create(AppModule);
    // **Si usas validación global de Pipes, recuerda agregar el enableCors**
    // app.useGlobalPipes(new ValidationPipe());
    // app.enableCors(); 
    
    await app.init();
    
    // Obtener la instancia de Express
    const expressApp: Express = app.getHttpAdapter().getInstance();
    cachedServer = expressApp;
  }
  return cachedServer;
}

// 👈 ESTE ES EL HANDLER QUE VERCEL BUSCA
export default async (req: VercelRequest, res: VercelResponse) => {
  const server = await bootstrap();
  server(req, res);
};