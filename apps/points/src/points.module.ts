import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ObservabilityModule } from '@app/observability';
import { pointsTypeOrmConfig } from './database/points-typeorm.config';
import { PointTransaction } from './infrastructure/entities/point-transaction.entity';
import { PointsBalance } from './infrastructure/entities/points-balance.entity';
import { PointTransactionRepository } from './infrastructure/repositories/point-transaction.repository';
import { PointsBalanceRepository } from './infrastructure/repositories/points-balance.repository';
import { PointsDomainService } from './domain/services/points.domain-service';
import { POINT_TRANSACTION_REPOSITORY } from './domain/repositories/point-transaction.repository.interface';
import { POINTS_BALANCE_REPOSITORY } from './domain/repositories/points-balance.repository.interface';
import { PointsController } from './presentation/points.controller';
import { PointsEventsHandler } from './application/events/points.events-handler';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ObservabilityModule,
    TypeOrmModule.forRoot(pointsTypeOrmConfig),
    TypeOrmModule.forFeature([PointTransaction, PointsBalance]),
  ],
  controllers: [PointsController, PointsEventsHandler],
  providers: [
    PointsDomainService,
    PointTransactionRepository,
    PointsBalanceRepository,
    {
      provide: POINT_TRANSACTION_REPOSITORY,
      useClass: PointTransactionRepository,
    },
    {
      provide: POINTS_BALANCE_REPOSITORY,
      useClass: PointsBalanceRepository,
    },
  ],
  exports: [PointsDomainService],
})
export class PointsModule {}
