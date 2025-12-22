import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { TypeOrmModule } from '@nestjs/typeorm';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ObservabilityModule } from '@app/observability';
import { UserController } from './user.controller';
import { UserEventsController } from './presentation/user.events.controller';
import { UserRegisteredEventHandler } from './application/events/user-registered.handler';
import { GetProfileQueryHandler } from './application/queries/get-profile.query';
import { UserProfileDomainService } from './domain/services/user-profile.domain-service';
import { UserProfileRepository } from './infrastructure/repositories/user-profile.repository';
import { USER_PROFILE_REPOSITORY } from './domain/repositories/user-profile.repository.interface';
import { ReferralDomainService } from './domain/services/referral.domain-service';
import { ReferralRepository } from './infrastructure/repositories/referral.repository';
import { REFERRAL_REPOSITORY } from './domain/repositories/referral.repository.interface';
import { userTypeOrmConfig } from './database/user-typeorm.config';
import { UserProfile } from './infrastructure/entities/user-profile.entity';
import { Referral } from './infrastructure/entities/referral.entity';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ObservabilityModule,
    TypeOrmModule.forRoot(userTypeOrmConfig),
    TypeOrmModule.forFeature([UserProfile, Referral]),
    ClientsModule.register([
      {
        name: 'NATS',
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
  controllers: [UserController, UserEventsController],
  providers: [
    UserProfileRepository,
    {
      provide: USER_PROFILE_REPOSITORY,
      useClass: UserProfileRepository,
    },
    ReferralRepository,
    {
      provide: REFERRAL_REPOSITORY,
      useClass: ReferralRepository,
    },
    UserProfileDomainService,
    ReferralDomainService,
    GetProfileQueryHandler,
    UserRegisteredEventHandler,
  ],
  exports: [UserProfileDomainService, ReferralDomainService],
})
export class UserModule {}
