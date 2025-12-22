/**
 * Value Object for Phone Number
 * Represents a valid Iranian phone number
 */
export class PhoneNumber {
  private readonly value: string;

  private constructor(value: string) {
    this.value = value;
  }

  static create(value: string): PhoneNumber {
    if (!this.isValid(value)) {
      throw new Error('Invalid phone number format');
    }
    return new PhoneNumber(value);
  }

  private static isValid(value: string): boolean {
    // Simple validation for Iranian mobile numbers
    // Expected format: +989xxxxxxxxx or 09xxxxxxxxx
    const phoneRegex = /^(\+98|0)9\d{9}$/;
    return phoneRegex.test(value);
  }

  getValue(): string {
    return this.value;
  }

  equals(other: PhoneNumber): boolean {
    return this.value === other.getValue();
  }
}
