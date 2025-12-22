import { Module } from '@nestjs/common';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ThrottlerModule } from '@nestjs/throttler';
import { ConfigModule } from '@nestjs/config';
import { GatewayController } from './gateway.controller';
import { MockPaymentController } from './mock-payment.controller';
import { ObservabilityModule } from '@app/observability';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ObservabilityModule,
    ThrottlerModule.forRoot([
      {
        ttl: 60000, // 1 minute
        limit: 100, // 100 requests per minute
      },
    ]),
    ClientsModule.register([
      {
        name: 'AUTH_SERVICE',
        transport: Transport.NATS,
        options: {
          servers: [
            process.env.NATS_URL || process.env.NATS_SERVERS || 'nats://localhost:4222',
          ],
        },
      },
      {
        name: 'USER_SERVICE',
        transport: Transport.NATS,
        options: {
          servers: [
            process.env.NATS_URL || process.env.NATS_SERVERS || 'nats://localhost:4222',
          ],
        },
      },
      {
        name: 'PURCHASE_SERVICE',
        transport: Transport.NATS,
        options: {
          servers: [
            process.env.NATS_URL || process.env.NATS_SERVERS || 'nats://localhost:4222',
          ],
        },
      },
      {
        name: 'POINTS_SERVICE',
        transport: Transport.NATS,
        options: {
          servers: [
            process.env.NATS_URL || process.env.NATS_SERVERS || 'nats://localhost:4222',
          ],
        },
      },
      {
        name: 'WHEEL_SERVICE',
        transport: Transport.NATS,
        options: {
          servers: [
            process.env.NATS_URL || process.env.NATS_SERVERS || 'nats://localhost:4222',
          ],
        },
      },
    ]),
  ],
  controllers: [GatewayController, MockPaymentController],
})
export class AppModule {}
