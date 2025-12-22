import { PhoneNumber } from '../value-objects/phone-number';
import { PasswordHash } from '../value-objects/password-hash';
import { ReferralCode } from '../value-objects/referral-code';

/**
 * User Aggregate Root
 * Represents a user in the authentication context
 * Enforces invariants:
 * - Phone number must be unique and valid
 * - Password must be hashed
 * - Referral code must be unique
 */
export class UserAggregate {
  private id: string;
  private phoneNumber: PhoneNumber;
  private passwordHash: PasswordHash;
  private referralCode: ReferralCode;
  private usedReferralCode: ReferralCode | null;
  private createdAt: Date;

  constructor(
    id: string,
    phoneNumber: PhoneNumber,
    passwordHash: PasswordHash,
    referralCode: ReferralCode,
    usedReferralCode: ReferralCode | null = null,
    createdAt: Date = new Date(),
  ) {
    this.id = id;
    this.phoneNumber = phoneNumber;
    this.passwordHash = passwordHash;
    this.referralCode = referralCode;
    this.usedReferralCode = usedReferralCode;
    this.createdAt = createdAt;
  }

  /**
   * Create a new user
   */
  static async create(
    id: string,
    phoneNumber: string,
    plainPassword: string,
    usedReferralCode?: string,
  ): Promise<UserAggregate> {
    const phoneNumberVO = PhoneNumber.create(phoneNumber);
    const passwordHashVO =
      await PasswordHash.createFromPlainText(plainPassword);
    const referralCodeVO = ReferralCode.generate();
    const usedReferralCodeVO = usedReferralCode
      ? ReferralCode.create(usedReferralCode)
      : null;

    return new UserAggregate(
      id,
      phoneNumberVO,
      passwordHashVO,
      referralCodeVO,
      usedReferralCodeVO,
    );
  }

  /**
   * Reconstruct user from persisted data (from DB)
   */
  static fromPersistence(
    id: string,
    phoneNumber: string,
    passwordHash: string,
    referralCode: string,
    usedReferralCode: string | null,
    createdAt: Date,
  ): UserAggregate {
    return new UserAggregate(
      id,
      PhoneNumber.create(phoneNumber),
      PasswordHash.fromHash(passwordHash),
      ReferralCode.create(referralCode),
      usedReferralCode ? ReferralCode.create(usedReferralCode) : null,
      createdAt,
    );
  }

  // Getters
  getId(): string {
    return this.id;
  }

  getPhoneNumber(): string {
    return this.phoneNumber.getValue();
  }

  getReferralCode(): string {
    return this.referralCode.getValue();
  }

  getUsedReferralCode(): string | null {
    return this.usedReferralCode?.getValue() ?? null;
  }

  getCreatedAt(): Date {
    return this.createdAt;
  }

  /**
   * Verify password
   */
  async verifyPassword(plainPassword: string): Promise<boolean> {
    return this.passwordHash.verify(plainPassword);
  }

  /**
   * Get password hash for storage
   */
  getPasswordHash(): string {
    return this.passwordHash.getValue();
  }

  /**
   * Check if user has used a referral code
   */
  hasUsedReferralCode(): boolean {
    return this.usedReferralCode !== null;
  }
}
