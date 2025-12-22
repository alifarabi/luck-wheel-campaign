import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { NATS_EVENTS } from '@app/contracts';
import { PointsDomainService } from '../../domain/services/points.domain-service';
import { PointReason } from '../../infrastructure/entities/point-transaction.entity';

const REFERRAL_BONUS_ASSIGNED = 'referral.bonus.assigned';

interface UserRegisteredPayload {
  id?: string;
  userId: string;
  phoneNumber?: string;
  referralCode?: string | null;
  referrerCode?: string | null;
}

interface ReferralBonusPayload {
  inviterId: string;
  inviteeId: string;
  correlationId?: string;
}

/**
 * ========================================================
 * SAGA 1: SIGNUP + PROFILE + REFERRAL + POINTS (CHOREOGRAPHY)
 * ========================================================
 * Points Service Participant
 * 
 * This controller contains event handlers for Saga 1, the choreography-based
 * signup flow. Points are awarded asynchronously based on events published
 * by Auth and User services.
 * 
 * Events consumed:
 *   1. user.registered - Awards signup bonus (+1 point)
 *   2. referral.bonus.assigned - Awards referral bonuses (inviter +1, invitee +1)
 * 
 * Idempotency: All handlers use correlationId to prevent duplicate point awards
 * 
 * See also:
 *   - apps/auth/src/application/commands/register-user.command.ts (initiator)
 *   - apps/user/src/application/events/user-registered.handler.ts (middle step)
 * ========================================================
 */
@Controller()
export class PointsEventsHandler {
  constructor(private readonly points: PointsDomainService) {}

  @EventPattern(NATS_EVENTS.USER_REGISTERED)
  async handleUserRegistered(@Payload() payload: UserRegisteredPayload) {
    if (!payload?.userId) {
      return;
    }

    const correlationId = payload.id || payload.referrerCode || payload.referralCode;

    await this.points.addPoints(
      payload.userId,
      1,
      PointReason.SIGNUP,
      {
        source: NATS_EVENTS.USER_REGISTERED,
        eventId: payload.id ?? null,
      },
      correlationId,
    );
  }

  /**
   * SAGA 1 - Step 4: Award referral bonuses
   * 
   * User service publishes referral.bonus.assigned when a referral link is established.
   * This handler awards:
   *   - Inviter: +1 point with reason REFERRAL_INVITER
   *   - Invitee: +1 point with reason REFERRAL_INVITEE
   * 
   * Idempotency: Uses correlationId with :inviter and :invitee suffixes
   */
  @EventPattern(REFERRAL_BONUS_ASSIGNED)
  async handleReferralBonus(@Payload() payload: ReferralBonusPayload) {
    if (!payload?.inviterId || !payload?.inviteeId) {
      return;
    }

    const baseCorrelation = payload.correlationId;
    const inviterCorrelation = baseCorrelation
      ? `${baseCorrelation}:inviter`
      : undefined;
    const inviteeCorrelation = baseCorrelation
      ? `${baseCorrelation}:invitee`
      : undefined;

    await Promise.all([
      this.points.addPoints(
        payload.inviterId,
        1,
        PointReason.REFERRAL_INVITER,
        { source: REFERRAL_BONUS_ASSIGNED },
        inviterCorrelation,
      ),
      this.points.addPoints(
        payload.inviteeId,
        1,
        PointReason.REFERRAL_INVITEE,
        { source: REFERRAL_BONUS_ASSIGNED },
        inviteeCorrelation,
      ),
    ]);
  }
}
