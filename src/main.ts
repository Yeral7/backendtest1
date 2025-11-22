// main.ts
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { VercelRequest, VercelResponse } from '@vercel/node';

// La función 'bootstrap' debe crearse y reutilizarse si es posible
let cachedServer: any;

async function bootstrap() {
  if (!cachedServer) {
    const app = await NestFactory.create(AppModule);
    await app.init();

    // Exportamos el manejador de Express/Koa
    const expressApp = app.getHttpAdapter().getInstance();
    cachedServer = expressApp;
  }
  return cachedServer;
}

// Este es el manejador (handler) que Vercel ejecutará
export default async (req: VercelRequest, res: VercelResponse) => {
  const server = await bootstrap();
  // El manejador de Express se usa para responder a la solicitud
  server(req, res);
};