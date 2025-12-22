import { Injectable } from '@nestjs/common';
import { NATS_EVENTS } from '@app/contracts';
import type { UserRegisteredEvent } from '@app/contracts';
import { UserProfileDomainService } from '../../domain/services/user-profile.domain-service';
import { ReferralDomainService } from '../../domain/services/referral.domain-service';

/**
 * ========================================================
 * SAGA 1: SIGNUP + PROFILE + REFERRAL + POINTS (CHOREOGRAPHY)
 * ========================================================
 * User Service Participant
 * 
 * This handler is part of Saga 1, consuming the user.registered event
 * published by the Auth service.
 * 
 * Responsibilities:
 *   1. Create UserProfile for the newly registered user
 *   2. Resolve referrer if referralCode was provided
 *   3. Create referral link between inviter and invitee
 *   4. Emit referral.bonus.assigned event for Points service
 * 
 * Idempotency: Profile creation is idempotent (checks if profile exists)
 * 
 * See also:
 *   - apps/auth/src/application/commands/register-user.command.ts (initiator)
 *   - apps/points/src/application/events/points.events-handler.ts (next step)
 * ========================================================
 */
@Injectable()
export class UserRegisteredEventHandler {
  constructor(
    private readonly profiles: UserProfileDomainService,
    private readonly referrals: ReferralDomainService,
  ) {}

  async handle(payload: UserRegisteredEvent) {
    console.log(`[User] Received USER_REGISTERED event:`, payload);
    if (!payload?.userId || !payload?.phoneNumber) {
      console.log('[User] Malformed event, ignoring');
      return; // ignore malformed events
    }

    // Idempotent profile creation
    const referrerCode = payload.referrerCode ?? payload.referralCode ?? null;
    let inviterId: string | null = null;

    if (referrerCode) {
      inviterId =
        await this.referrals.resolveInviterIdByReferralCode(referrerCode);
    }

    const profile = await this.profiles.createProfile(
      payload.userId,
      payload.phoneNumber,
      inviterId,
    );

    if (inviterId) {
      await this.referrals.createReferralLink(
        inviterId,
        profile.getId(),
        payload.userId,
      );
    }
  }
}
