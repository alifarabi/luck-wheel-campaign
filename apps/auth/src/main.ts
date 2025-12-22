import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { Transport, MicroserviceOptions } from '@nestjs/microservices';
import { AuthModule } from './auth.module';
import { ValidationPipe, Logger } from '@nestjs/common';
import {
  CorrelationIdService,
  RpcLoggingInterceptor,
} from '@app/observability';

async function bootstrap() {
  const logger = new Logger('AuthMain');

  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AuthModule,
    {
      transport: Transport.NATS,
      options: {
        servers: [
          process.env.NATS_URL || process.env.NATS_SERVERS || 'nats://localhost:4222',
        ],
        queue: 'auth-service-queue',
      },
    },
  );

  const correlation = app.get(CorrelationIdService);

  app.useGlobalInterceptors(new RpcLoggingInterceptor(correlation));

  // Enable validation for incoming messages (works for microservices)
  app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }));

  await app.listen();
  logger.log('🔐 Auth service is listening on NATS');
}
bootstrap();
