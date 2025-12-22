/**
 * Value Object for Referral Code
 * Represents a unique referral code
 */
import { randomBytes } from 'crypto';

export class ReferralCode {
  private readonly code: string;

  private constructor(code: string) {
    this.code = code;
  }

  /**
   * Generate a new unique referral code
   */
  static generate(): ReferralCode {
    const code = randomBytes(6).toString('hex').toUpperCase();
    return new ReferralCode(code);
  }

  /**
   * Create from existing code
   */
  static create(code: string): ReferralCode {
    if (!code || code.length === 0) {
      throw new Error('Invalid referral code');
    }
    return new ReferralCode(code);
  }

  getValue(): string {
    return this.code;
  }

  equals(other: ReferralCode): boolean {
    return this.code === other.getValue();
  }
}
