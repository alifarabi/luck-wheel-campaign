import { randomUUID, createHash } from 'crypto';

/**
 * UserProfile Aggregate Root
 * Owns business-facing user profile (no credentials here).
 */
export class UserProfileAggregate {
  private constructor(
    private readonly id: string,
    private readonly phoneNumber: string,
    private readonly referralCode: string,
    private readonly inviterId: string | null,
    private readonly createdAt: Date,
    private readonly updatedAt: Date,
  ) {}

  // Factory methods
  static createNew(
    id: string,
    phoneNumber: string,
    inviterId: string | null,
  ): UserProfileAggregate {
    const referralCode = UserProfileAggregate.generateReferralCode(phoneNumber);
    const now = new Date();
    return new UserProfileAggregate(
      id,
      phoneNumber,
      referralCode,
      inviterId,
      now,
      now,
    );
  }

  static rehydrate(props: {
    id: string;
    phoneNumber: string;
    referralCode: string;
    inviterId: string | null;
    createdAt: Date;
    updatedAt: Date;
  }): UserProfileAggregate {
    return new UserProfileAggregate(
      props.id,
      props.phoneNumber,
      props.referralCode,
      props.inviterId,
      props.createdAt,
      props.updatedAt,
    );
  }

  private static generateReferralCode(seed: string): string {
    const raw = `${seed}-${randomUUID()}`;
    return createHash('sha256').update(raw).digest('hex').slice(0, 10).toUpperCase();
  }

  // Getters
  getId(): string {
    return this.id;
  }

  getPhoneNumber(): string {
    return this.phoneNumber;
  }

  getReferralCode(): string {
    return this.referralCode;
  }

  getInviterId(): string | null {
    return this.inviterId;
  }

  getCreatedAt(): Date {
    return this.createdAt;
  }

  getUpdatedAt(): Date {
    return this.updatedAt;
  }

  toPersistence() {
    return {
      id: this.id,
      phoneNumber: this.phoneNumber,
      referralCode: this.referralCode,
      inviterId: this.inviterId,
      createdAt: this.createdAt,
      updatedAt: this.updatedAt,
    };
  }
}
