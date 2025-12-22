import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { WheelModule } from './wheel.module';
import {
  CorrelationIdMiddleware,
  CorrelationIdService,
  HttpLoggingInterceptor,
  RpcLoggingInterceptor,
} from '@app/observability';

async function bootstrap() {
  const app = await NestFactory.create(WheelModule, {
    logger: ['error', 'warn', 'log'],
    bufferLogs: true,
  });

  const correlation = app.get(CorrelationIdService);
  const correlationMiddleware = new CorrelationIdMiddleware(correlation);
  app.use(correlationMiddleware.use.bind(correlationMiddleware));
  app.useGlobalInterceptors(
    new HttpLoggingInterceptor(correlation),
    new RpcLoggingInterceptor(correlation),
  );

  app.connectMicroservice<MicroserviceOptions>({
    transport: Transport.NATS,
    options: {
      servers: [
        process.env.NATS_URL ||
          process.env.NATS_SERVERS ||
          'nats://localhost:4222',
      ],
      queue: 'wheel-service-queue',
    },
  });

  await app.startAllMicroservices();
  const port = process.env.WHEEL_PORT || 3008;
  await app.listen(port);
  app
    .getLogger()
    .log(`🎡 Wheel service HTTP listening on ${port} and NATS connected`);
}

bootstrap();
