import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { USER_PROFILE_REPOSITORY } from '../repositories/user-profile.repository.interface';
import type { IUserProfileRepository } from '../repositories/user-profile.repository.interface';
import { REFERRAL_REPOSITORY } from '../repositories/referral.repository.interface';
import type { IReferralRepository } from '../repositories/referral.repository.interface';

@Injectable()
export class ReferralDomainService {
  constructor(
    @Inject(USER_PROFILE_REPOSITORY)
    private readonly userProfiles: IUserProfileRepository,
    @Inject(REFERRAL_REPOSITORY)
    private readonly referrals: IReferralRepository,
    @Inject('NATS') private readonly natsClient: ClientProxy,
  ) {}

  async resolveInviterIdByReferralCode(referralCode: string): Promise<string | null> {
    const inviter = await this.userProfiles.findByReferralCode(referralCode);
    return inviter ? inviter.getId() : null;
  }

  async createReferralLink(inviterId: string, inviteeId: string, correlationId?: string): Promise<void> {
    const exists = await this.referrals.exists(inviterId, inviteeId);
    if (exists) {
      return; // idempotent
    }
    await this.referrals.create(inviterId, inviteeId);

    // Emit referral.bonus.assigned for Points service to award points
    this.natsClient.emit('referral.bonus.assigned', {
      inviterId,
      inviteeId,
      correlationId: correlationId ?? inviteeId,
    });
  }
}
