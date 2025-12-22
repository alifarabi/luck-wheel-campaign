import { UserProfileAggregate } from '../aggregates/user-profile.aggregate';

/**
 * UserProfile Repository Interface
 * Defines contract for persistence operations
 */
export interface IUserProfileRepository {
  findById(id: string): Promise<UserProfileAggregate | null>;
  findByPhoneNumber(phoneNumber: string): Promise<UserProfileAggregate | null>;
  findByReferralCode(
    referralCode: string,
  ): Promise<UserProfileAggregate | null>;
  save(userProfile: UserProfileAggregate): Promise<void>;
  update(userProfile: UserProfileAggregate): Promise<void>;
}

export const USER_PROFILE_REPOSITORY = Symbol('IUserProfileRepository');
