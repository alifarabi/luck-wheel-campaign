import { Injectable } from '@nestjs/common';
import { UserProfileDomainService } from '../../domain/services/user-profile.domain-service';

/**
 * Get User Profile Query
 */
export class GetProfileQuery {
  constructor(public readonly userId: string) {}
}

/**
 * Get User Profile Query Handler
 */
@Injectable()
export class GetProfileQueryHandler {
  constructor(private readonly userProfileService: UserProfileDomainService) {}

  async execute(query: GetProfileQuery) {
    const profile = await this.userProfileService.getProfile(query.userId);
    if (!profile) {
      return null;
    }

    return {
      id: profile.getId(),
      phoneNumber: profile.getPhoneNumber(),
      referralCode: profile.getReferralCode(),
      inviterId: profile.getInviterId(),
      createdAt: profile.getCreatedAt(),
    };
  }
}
