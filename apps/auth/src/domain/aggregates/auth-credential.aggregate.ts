import { PhoneNumber } from '../value-objects/phone-number';
import { PasswordHash } from '../value-objects/password-hash';

/**
 * AuthCredential Aggregate Root
 * Represents authentication credentials only (no profile/referral data).
 */
export class AuthCredentialAggregate {
  private id: string;
  private phoneNumber: PhoneNumber;
  private passwordHash: PasswordHash;
  private createdAt: Date;

  private constructor(
    id: string,
    phoneNumber: PhoneNumber,
    passwordHash: PasswordHash,
    createdAt: Date = new Date(),
  ) {
    this.id = id;
    this.phoneNumber = phoneNumber;
    this.passwordHash = passwordHash;
    this.createdAt = createdAt;
  }

  /**
   * Create new credentials from plain data
   */
  static async create(
    id: string,
    phoneNumber: string,
    plainPassword: string,
  ): Promise<AuthCredentialAggregate> {
    const phoneNumberVO = PhoneNumber.create(phoneNumber);
    const passwordHashVO = await PasswordHash.createFromPlainText(plainPassword);

    return new AuthCredentialAggregate(id, phoneNumberVO, passwordHashVO);
  }

  /**
   * Rehydrate from persistence
   */
  static fromPersistence(
    id: string,
    phoneNumber: string,
    passwordHash: string,
    createdAt: Date,
  ): AuthCredentialAggregate {
    return new AuthCredentialAggregate(
      id,
      PhoneNumber.create(phoneNumber),
      PasswordHash.fromHash(passwordHash),
      createdAt,
    );
  }

  getId(): string {
    return this.id;
  }

  getPhoneNumber(): string {
    return this.phoneNumber.getValue();
  }

  getCreatedAt(): Date {
    return this.createdAt;
  }

  getPasswordHash(): string {
    return this.passwordHash.getValue();
  }

  async verifyPassword(plainPassword: string): Promise<boolean> {
    return this.passwordHash.verify(plainPassword);
  }
}
