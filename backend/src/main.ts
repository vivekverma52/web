import 'reflect-metadata';
// Prevent ECONNRESET / EPIPE from crashing the process when clients abruptly disconnect
process.on('uncaughtException', (err: any) => {
  if (['ECONNRESET', 'EPIPE', 'ETIMEDOUT'].includes(err?.code)) return;
  console.error('Uncaught exception:', err);
});
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { SwaggerModule, DocumentBuilder } from '@nestjs/swagger';
import { AppModule } from './app.module';
import { StompService } from './modules/websocket/stomp.service';
import { WebsocketService } from './modules/websocket/websocket.service';

async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // CORS
  app.enableCors({
    origin: [
      process.env.FRONTEND_URL || 'http://localhost:8080',
      /localhost:\d+/,
    ],
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
    allowedHeaders: [
      'Authorization', 'Content-Type', 'Accept',
      'X-Requested-With', 'Range', 'If-None-Match', 'Cache-Control',
    ],
    exposedHeaders: ['Content-Range', 'Accept-Ranges', 'ETag'],
    credentials: true,
  });

  // Validation
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: false,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );

  // Swagger
  const swaggerConfig = new DocumentBuilder()
    .setTitle('Turret Command Center API')
    .setDescription('Backend API for managing VoIP turrets and communication infrastructure')
    .setVersion('1.0')
    .addBearerAuth()
    .build();
  const document = SwaggerModule.createDocument(app, swaggerConfig);
  SwaggerModule.setup('swagger', app, document);

  // Wire WebSocket Service → STOMP Service
  const stompService = app.get(StompService);
  const wsService = app.get(WebsocketService);
  wsService.setStompService(stompService);

  const port = process.env.PORT || 8083;
  await app.listen(port);

  // Attach SockJS/STOMP after HTTP server is up
  const httpServer = app.getHttpServer();
  stompService.attach(httpServer, '/ws/websocket');

  console.log(`🚀 Server running on http://localhost:${port}`);
  console.log(`📡 WebSocket (STOMP/SockJS) at ws://localhost:${port}/ws/websocket`);
  console.log(`📚 Swagger UI at http://localhost:${port}/swagger`);
}

bootstrap();
