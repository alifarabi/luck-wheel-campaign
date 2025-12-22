import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ObservabilityModule } from '@app/observability';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ScheduleModule } from '@nestjs/schedule';
import { Purchase, purchaseTypeOrmConfig } from '@app/contracts';
import { PendingPointAward } from './infrastructure/entities/pending-point-award.entity';
import { PurchaseController as LegacyPurchaseController } from './purchase.controller';
import { PurchaseService } from './purchase.service';
import { PurchaseController } from './presentation/purchase.controller';
import { PurchaseDomainService } from './domain/services/purchase.domain-service';
import { OrderRepository } from './infrastructure/repositories/order.repository';
import { ORDER_REPOSITORY } from './domain/repositories/order.repository.interface';
import { PendingPointAwardRepository } from './infrastructure/repositories/pending-point-award.repository';
import { PENDING_POINT_AWARD_REPOSITORY } from './domain/repositories/pending-point-award.repository.interface';
import { PendingPointsRetryJob } from './application/jobs/pending-points-retry.job';
import { TypeOrmModule } from '@nestjs/typeorm';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ObservabilityModule,
    ScheduleModule.forRoot(),
    TypeOrmModule.forRoot(purchaseTypeOrmConfig),
    TypeOrmModule.forFeature([Purchase, PendingPointAward]),
    ClientsModule.register([
      {
        name: 'NATS_SERVICE',
        transport: Transport.NATS,
        options: {
          servers: (process.env.NATS_SERVERS || 'nats://localhost:4222').split(
            ',',
          ),
        },
      },
    ]),
  ],
  controllers: [PurchaseController, LegacyPurchaseController],
  providers: [
    PurchaseService,
    PurchaseDomainService,
    OrderRepository,
    {
      provide: ORDER_REPOSITORY,
      useClass: OrderRepository,
    },
    PendingPointAwardRepository,
    {
      provide: PENDING_POINT_AWARD_REPOSITORY,
      useClass: PendingPointAwardRepository,
    },
    PendingPointsRetryJob,
  ],
  exports: [PurchaseService, PurchaseDomainService],
})
export class PurchaseModule {}
