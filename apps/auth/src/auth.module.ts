import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { JwtModule } from '@nestjs/jwt';
import { ClientsModule, Transport } from '@nestjs/microservices';
import { ConfigModule } from '@nestjs/config';
import { authTypeOrmConfig } from './database/auth-typeorm.config';
import { ObservabilityModule } from '@app/observability';

// Presentation Layer
import { AuthController } from './presentation/auth.controller';

// Application Layer
import { RegisterUserCommandHandler } from './application/commands/register-user.command';
import { LoginUserQueryHandler } from './application/queries/login-user.query';
import { ValidateTokenQueryHandler } from './application/queries/validate-token.query';

// Domain Layer
import { AuthenticationDomainService } from './domain/services/authentication.domain-service';
import { CREDENTIAL_REPOSITORY } from './domain/repositories/credential.repository.interface';

// Infrastructure Layer
import { CredentialRepository } from './infrastructure/repositories/credential.repository';
import { JwtTokenGeneratorAdapter } from './infrastructure/adapters/jwt-token-generator.adapter';
import { JwtTokenValidatorAdapter } from './infrastructure/adapters/jwt-token-validator.adapter';
import { AuthCredential } from './infrastructure/entities/auth-credential.entity';
import { UserRegisteredPublisher } from './infrastructure/events/user-registered.publisher';



@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    ObservabilityModule,
    TypeOrmModule.forRoot(authTypeOrmConfig),
    TypeOrmModule.forFeature([AuthCredential]),
    JwtModule.register({
      secret: process.env.JWT_SECRET || 'your-secret-key',
      signOptions: { expiresIn: '7d' },
    }),
    ClientsModule.register([
      {
        name: 'NATS',
        transport: Transport.NATS,
        options: {
          servers: [
            process.env.NATS_URL || process.env.NATS_SERVERS || 'nats://localhost:4222',
          ],
        },
      },
    ]),
  ],
  controllers: [AuthController],
  providers: [
    // Infrastructure Adapters (must be registered first)
    JwtTokenGeneratorAdapter,
    JwtTokenValidatorAdapter,
    UserRegisteredPublisher,

    // Domain Repositories
    CredentialRepository,
    {
      provide: CREDENTIAL_REPOSITORY,
      useClass: CredentialRepository,
    },

    // Domain Services
    AuthenticationDomainService,

    // Application Handlers
    RegisterUserCommandHandler,
    {
      provide: LoginUserQueryHandler,
      useFactory: (
        authService: AuthenticationDomainService,
        jwtGenerator: JwtTokenGeneratorAdapter,
      ) => {
        return new LoginUserQueryHandler(authService, jwtGenerator);
      },
      inject: [AuthenticationDomainService, JwtTokenGeneratorAdapter],
    },
    {
      provide: ValidateTokenQueryHandler,
      useFactory: (jwtValidator: JwtTokenValidatorAdapter) => {
        return new ValidateTokenQueryHandler(jwtValidator);
      },
      inject: [JwtTokenValidatorAdapter],
    },
  ],
  exports: [AuthenticationDomainService, CredentialRepository],
})
export class AuthModule {}
