import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { ObservabilityModule } from '@app/observability';







































































































































}  }    `);      ALTER TABLE orders DROP COLUMN IF EXISTS "pointsAwarded"    await queryRunner.query(`    // Remove pointsAwarded column from orders table    await queryRunner.dropTable('pending_point_awards');    // Drop table    );      'IDX_pending_point_awards_userId',      'pending_point_awards',    await queryRunner.dropIndex(    );      'IDX_pending_point_awards_orderId',      'pending_point_awards',    await queryRunner.dropIndex(    );      'IDX_pending_point_awards_status',      'pending_point_awards',    await queryRunner.dropIndex(    // Drop indexes  public async down(queryRunner: QueryRunner): Promise<void> {  }    );      }),        columnNames: ['status'],        name: 'IDX_pending_point_awards_status',      new TableIndex({      'pending_point_awards',    await queryRunner.createIndex(    );      }),        isUnique: true,        columnNames: ['orderId'],        name: 'IDX_pending_point_awards_orderId',      new TableIndex({      'pending_point_awards',    await queryRunner.createIndex(    );      }),        columnNames: ['userId'],        name: 'IDX_pending_point_awards_userId',      new TableIndex({      'pending_point_awards',    await queryRunner.createIndex(    // Create indexes    );      true,      }),        ],          },            isNullable: true,            type: 'timestamp',            name: 'completedAt',          {          },            default: 'CURRENT_TIMESTAMP',            type: 'timestamp',            name: 'updatedAt',          {          },            default: 'CURRENT_TIMESTAMP',            type: 'timestamp',            name: 'createdAt',          {          },            default: "'PENDING'",            enum: ['PENDING', 'COMPLETED', 'FAILED'],            type: 'enum',            name: 'status',          {          },            isNullable: true,            type: 'text',            name: 'lastError',          {          },            default: 10,            type: 'integer',            name: 'maxRetries',          {          },            default: 0,            type: 'integer',            name: 'retriesCount',          {          },            isNullable: false,            type: 'integer',            name: 'purchaseAmount',          {          },            isNullable: false,            type: 'integer',            name: 'pointsAmount',          {          },            isNullable: false,            type: 'uuid',            name: 'orderId',          {          },            isNullable: false,            type: 'uuid',            name: 'userId',          {          },            default: 'gen_random_uuid()',            generationStrategy: 'uuid',            isPrimary: true,            type: 'uuid',            name: 'id',          {        columns: [        name: 'pending_point_awards',      new Table({    await queryRunner.createTable(    // Create pending_point_awards table    `);      ADD COLUMN IF NOT EXISTS "pointsAwarded" boolean NOT NULL DEFAULT false      ALTER TABLE orders    await queryRunner.query(`    // Add pointsAwarded column to orders table  public async up(queryRunner: QueryRunner): Promise<void> {{  implements MigrationInterfaceexport class AddPointsAwardedAndPendingPointAwards1703174400000import { TypeOrmModule } from '@nestjs/typeorm';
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
