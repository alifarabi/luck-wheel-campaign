import { Injectable, Logger } from '@nestjs/common';
import { v4 as uuidv4 } from 'uuid';
import { AuthenticationDomainService } from '../../domain/services/authentication.domain-service';
import { UserRegisteredPublisher } from '../../infrastructure/events/user-registered.publisher';

/**
 * Register User Command
 * Application command to register a new user
 */
export class RegisterUserCommand {
  constructor(
    readonly phoneNumber: string,
    readonly password: string,
    readonly referralCode?: string,
  ) {}
}

/**
 * Register User Command Handler
 * Implements the register use case
 *
 * ========================================================
 * SAGA 1: SIGNUP + PROFILE + REFERRAL + POINTS (CHOREOGRAPHY)
 * ========================================================
 * This handler initiates Saga 1 by publishing the user.registered event.
 *
 * Saga Pattern: CHOREOGRAPHY (Event-Driven)
 * Participants:
 *   1. Auth Service (this service) - Registers user, publishes user.registered
 *   2. User Service - Consumes user.registered, creates profile, publishes referral.bonus.assigned
 *   3. Points Service - Consumes user.registered and referral.bonus.assigned, awards points
 *
 * Flow:
 *   Step 1: Auth registers user and publishes user.registered event
 *   Step 2: User service creates profile and referral link (if applicable)
 *   Step 3: Points service awards signup bonus (+1 point)
 *   Step 4: Points service awards referral bonuses (inviter +1, invitee +1)
 *
 * Idempotency: Points service uses correlationId to prevent duplicate awards
 *
 * See also:
 *   - apps/user/src/application/events/user-registered.handler.ts
 *   - apps/points/src/application/events/points.events-handler.ts
 * ========================================================
 */
@Injectable()
export class RegisterUserCommandHandler {
  private readonly logger = new Logger(RegisterUserCommandHandler.name);

  constructor(
    private authService: AuthenticationDomainService,
    private userRegisteredPublisher: UserRegisteredPublisher,
  ) {}

  async execute(command: RegisterUserCommand) {
    const userId = uuidv4();

    const user = await this.authService.registerUser(
      userId,
      command.phoneNumber,
      command.password,
    );

    this.logger.log(`[Auth] User registered: ${userId}, publishing event...`);
    await this.userRegisteredPublisher.publish({
      userId,
      phoneNumber: user.getPhoneNumber(),
      referralCode: command.referralCode ?? null,
    });
    this.logger.log(`[Auth] USER_REGISTERED event published for ${userId}`);

    return {
      id: user.getId(),
      phoneNumber: user.getPhoneNumber(),
      createdAt: user.getCreatedAt(),
    };
  }
}
