// src/handler.ts o main.ts (Si lo renombras)

import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { ValidationPipe } from '@nestjs/common';
import { Express } from 'express';
import type { VercelRequest, VercelResponse } from '@vercel/node';

// Usamos una variable cacheada para reutilizar la instancia de Nest.js
// Esto es crucial para la eficiencia y velocidad en el entorno Serverless.
let cachedServer: Express;

async function bootstrapServer(): Promise<Express> {
  if (!cachedServer) {
    const app = await NestFactory.create(AppModule);

    // Configuración global (Pipes, Prefijo, CORS) - Mantenemos tu lógica
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: false,
        forbidNonWhitelisted: false,
      }),
    );
    app.setGlobalPrefix('api/v1');
    app.enableCors({
      origin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:3000',
      credentials: true,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    });

    // En lugar de listen, inicializamos la aplicación
    await app.init();
    
    // Obtenemos la instancia subyacente de Express para Vercel
    cachedServer = app.getHttpAdapter().getInstance();
  }
  return cachedServer;
}

// 👈 ESTE ES EL HANDLER SERVERLESS QUE VERCEL EJECUTA
export default async function (req: VercelRequest, res: VercelResponse) {
  const server = await bootstrapServer();
  // El servidor Express cacheado maneja la petición (req, res)
  server(req, res);
}