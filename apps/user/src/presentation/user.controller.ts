import { Controller, Get, Param, Req, NotFoundException } from '@nestjs/common';
import {
  GetProfileQueryHandler,
  GetProfileQuery,
} from '../application/queries/get-profile.query';
import { UserProfileDomainService } from '../domain/services/user-profile.domain-service';

@Controller('users')
export class UserController {
  constructor(
    private readonly getProfileHandler: GetProfileQueryHandler,
    private readonly userProfiles: UserProfileDomainService,
  ) {}

  @Get('me')
  async getMe(@Req() req: any) {
    const userId = req?.user?.sub || req?.headers?.['x-user-id'];
    if (!userId) {
      throw new NotFoundException('user_id missing from request context');
    }
    const query = new GetProfileQuery(String(userId));
    const profile = await this.getProfileHandler.execute(query);
    if (!profile) {
      throw new NotFoundException('User profile not found');
    }
    return profile;
  }

  @Get('referral')
  async getReferral(@Req() req: any) {
    const userId = req?.user?.sub || req?.headers?.['x-user-id'];
    if (!userId) {
      throw new NotFoundException('user_id missing from request context');
    }

    const profile = await this.userProfiles.getProfile(String(userId));
    if (!profile) {
      throw new NotFoundException('User profile not found');
    }

    let inviter: any = null;
    if (profile.getInviterId()) {
      inviter = await this.userProfiles.getProfile(profile.getInviterId()!);
    }

    return {
      referralCode: profile.getReferralCode(),
      inviter: inviter
        ? {
            id: inviter.getId(),
            phoneNumber: inviter.getPhoneNumber(),
          }
        : null,
    };
  }

  @Get(':id')
  async getById(@Param('id') id: string) {
    const profile = await this.userProfiles.getProfile(id);
    if (!profile) {
      throw new NotFoundException('User profile not found');
    }
    return {
      id: profile.getId(),
      phoneNumber: profile.getPhoneNumber(),
      referralCode: profile.getReferralCode(),
      inviterId: profile.getInviterId(),
      createdAt: profile.getCreatedAt(),
      updatedAt: profile.getUpdatedAt(),
    };
  }
}
