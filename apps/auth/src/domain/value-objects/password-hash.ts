/**
 * Value Object for Password Hash
 * Handles password hashing and verification
 */
import * as bcrypt from 'bcrypt';

const SALT_ROUNDS = 10;

export class PasswordHash {
  private readonly hash: string;

  private constructor(hash: string) {
    this.hash = hash;
  }

  /**
   * Create a new password hash from a plain text password
   */
  static async createFromPlainText(
    plainPassword: string,
  ): Promise<PasswordHash> {
    const hash = await bcrypt.hash(plainPassword, SALT_ROUNDS);
    return new PasswordHash(hash);
  }

  /**
   * Create a password hash from an existing hash (from DB)
   */
  static fromHash(hash: string): PasswordHash {
    return new PasswordHash(hash);
  }

  /**
   * Verify if a plain password matches this hash
   */
  async verify(plainPassword: string): Promise<boolean> {
    return bcrypt.compare(plainPassword, this.hash);
  }

  /**
   * Get the hash value (for storage in DB)
   */
  getValue(): string {
    return this.hash;
  }
}
