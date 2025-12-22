import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { Transport, MicroserviceOptions } from '@nestjs/microservices';
import { Logger } from '@nestjs/common';
import { PurchaseModule } from './purchase.module';
import {
  CorrelationIdService,
  RpcLoggingInterceptor,
} from '@app/observability';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    PurchaseModule,
    {
      transport: Transport.NATS,
      options: {
        servers: (process.env.NATS_SERVERS || 'nats://localhost:4222').split(
          ',',
        ),
        queue: 'purchase-service-queue',
      },
    },
  );

  const correlation = app.get(CorrelationIdService);
  app.useGlobalInterceptors(new RpcLoggingInterceptor(correlation));

  await app.listen();
  app.get(Logger).log('💰 Purchase service is listening on NATS');
}
bootstrap();
