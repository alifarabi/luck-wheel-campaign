import { Injectable, Inject } from '@nestjs/common';
import { UserProfileAggregate } from '../aggregates/user-profile.aggregate';
import { USER_PROFILE_REPOSITORY } from '../repositories/user-profile.repository.interface';
import type { IUserProfileRepository } from '../repositories/user-profile.repository.interface';

/**
 * UserProfile Domain Service
 * Contains domain logic for user profile operations
 */
@Injectable()
export class UserProfileDomainService {
  constructor(
    @Inject(USER_PROFILE_REPOSITORY)
    private readonly userProfileRepository: IUserProfileRepository,
  ) {}

  async getProfile(userId: string): Promise<UserProfileAggregate | null> {
    return this.userProfileRepository.findById(userId);
  }

  async getProfileByPhoneNumber(
    phoneNumber: string,
  ): Promise<UserProfileAggregate | null> {
    return this.userProfileRepository.findByPhoneNumber(phoneNumber);
  }

  async createProfile(
    id: string,
    phoneNumber: string,
    inviterId: string | null,
  ): Promise<UserProfileAggregate> {
    const existing = await this.userProfileRepository.findById(id);
    if (existing) {
      console.log(
        `[User] Profile already exists for ${id}, returning existing`,
      );
      return existing; // idempotent
    }

    console.log(`[User] Creating new profile for ${id}`);
    const profile = UserProfileAggregate.createNew(id, phoneNumber, inviterId);
    await this.userProfileRepository.save(profile);
    console.log(`[User] ✅ Profile created successfully for ${id}`);
    return profile;
  }
}
