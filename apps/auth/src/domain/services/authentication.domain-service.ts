import { Injectable, Inject } from '@nestjs/common';
import { AuthCredentialAggregate } from '../aggregates/auth-credential.aggregate';
import type { ICredentialRepository } from '../repositories/credential.repository.interface';
import { CREDENTIAL_REPOSITORY } from '../repositories/credential.repository.interface';

/**
 * Authentication Domain Service
 * Handles authentication business logic
 */
@Injectable()
export class AuthenticationDomainService {
  constructor(
    @Inject(CREDENTIAL_REPOSITORY)
    private credentialRepository: ICredentialRepository,
  ) {}

  /**
   * Validate user login credentials
   */
  async validateCredentials(
    phoneNumber: string,
    plainPassword: string,
  ): Promise<AuthCredentialAggregate | null> {
    const user = await this.credentialRepository.findByPhoneNumber(
      phoneNumber,
    );

    if (!user) {
      return null;
    }

    const passwordValid = await user.verifyPassword(plainPassword);

    if (!passwordValid) {
      return null;
    }

    return user;
  }

  /**
   * Check if phone number is available for registration
   */
  async isPhoneNumberAvailable(phoneNumber: string): Promise<boolean> {
    return !(await this.credentialRepository.existsByPhoneNumber(phoneNumber));
  }

  /**
   * Register new user
   */
  async registerUser(
    id: string,
    phoneNumber: string,
    plainPassword: string,
  ): Promise<AuthCredentialAggregate> {
    // Check phone number availability
    const isAvailable = await this.isPhoneNumberAvailable(phoneNumber);
    if (!isAvailable) {
      throw new Error('Phone number already registered');
    }

    // Create user aggregate
    const user = await AuthCredentialAggregate.create(
      id,
      phoneNumber,
      plainPassword,
    );

    // Persist user
    await this.credentialRepository.save(user);

    return user;
  }
}
