import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import {
  GetProfileQueryHandler,
  GetProfileQuery,
} from './application/queries/get-profile.query';
import { ReferralDomainService } from './domain/services/referral.domain-service';

@Controller()
export class UserController {
  constructor(
    private readonly getProfileQueryHandler: GetProfileQueryHandler,
    private readonly referralDomainService: ReferralDomainService,
  ) {}

  @MessagePattern({ cmd: 'getProfile' })
  async getUserProfile(@Payload() data: { userId: string }) {
    const query = new GetProfileQuery(data.userId);
    console.log('query', query);
    const profile = await this.getProfileQueryHandler.execute(query);
    console.log('profile', profile);

    return profile;
  }

  @MessagePattern({ cmd: 'getUserReferralCode' })
  async getUserReferralCode(@Payload() data: { userId: string }) {
    const query = new GetProfileQuery(data.userId);
    const profile = await this.getProfileQueryHandler.execute(query);
    return { referralCode: profile?.referralCode ?? null };
  }

  @MessagePattern({ cmd: 'markReferralUsed' })
  async markReferralAsUsed(
    @Payload() data: { userId: string; referralCode: string },
  ) {
    const inviterId =
      await this.referralDomainService.resolveInviterIdByReferralCode(
        data.referralCode,
      );

    if (!inviterId) {
      return { success: false, error: 'Invalid referral code' };
    }

    await this.referralDomainService.createReferralLink(
      inviterId,
      data.userId,
      data.userId,
    );

    return { success: true };
  }
}
