import { UserAggregate } from '../aggregates/user.aggregate';

/**
 * Repository interface for User aggregate
 * Defines contract for persistence operations
 */
export interface IUserRepository {
  /**
   * Save a new user or update existing
   */
  save(user: UserAggregate): Promise<void>;

  /**
   * Find user by ID
   */
  findById(id: string): Promise<UserAggregate | null>;

  /**
   * Find user by phone number
   */
  findByPhoneNumber(phoneNumber: string): Promise<UserAggregate | null>;

  /**
   * Check if phone number exists
   */
  existsByPhoneNumber(phoneNumber: string): Promise<boolean>;
}

export const USER_REPOSITORY = Symbol('IUserRepository');
