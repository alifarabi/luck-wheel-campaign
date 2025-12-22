import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ObservabilityModule } from '@app/observability';
import { wheelTypeOrmConfig } from './database/wheel-typeorm.config';
import { WheelSpin } from './infrastructure/entities/wheel-spin.entity';
import { UserReward } from './infrastructure/entities/user-reward.entity';
import { WheelSpinRepository } from './infrastructure/repositories/wheel-spin.repository';
import { UserRewardRepository } from './infrastructure/repositories/user-reward.repository';
import { WheelDomainService } from './domain/services/wheel.domain-service';
import {
  WHEEL_SPIN_REPOSITORY,
  USER_REWARD_REPOSITORY,
} from './domain/repositories/wheel.repository.interface';
import { WheelController } from './presentation/wheel.controller';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ObservabilityModule,
    TypeOrmModule.forRoot(wheelTypeOrmConfig),
    TypeOrmModule.forFeature([WheelSpin, UserReward]),
    ClientsModule.register([
      {
        name: 'POINTS_SERVICE',
        transport: Transport.NATS,
        options: {
          servers: [
            process.env.NATS_URL ||
              process.env.NATS_SERVERS ||
              'nats://localhost:4222',
          ],
        },
      },
    ]),
  ],
  controllers: [WheelController],
  providers: [
    WheelSpinRepository,
    UserRewardRepository,
    {
      provide: WHEEL_SPIN_REPOSITORY,
      useClass: WheelSpinRepository,
    },
    {
      provide: USER_REWARD_REPOSITORY,
      useClass: UserRewardRepository,
    },
    WheelDomainService,
  ],
  exports: [WheelDomainService],
})
export class WheelModule {}
