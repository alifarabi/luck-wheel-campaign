import { Injectable } from '@nestjs/common';
import { AuthenticationDomainService } from '../../domain/services/authentication.domain-service';

/**
 * Login User Query
 * Application query to authenticate user
 */
export class LoginUserQuery {
  constructor(
    readonly phoneNumber: string,
    readonly password: string,
  ) {}
}

/**
 * JWT Token Generator interface
 * Abstraction for token generation (injected from infrastructure)
 */
export interface JwtTokenGenerator {
  generate(payload: { sub: string; phoneNumber: string }): Promise<string>;
}

/**
 * Login User Query Handler
 * Implements the login use case
 */
@Injectable()
export class LoginUserQueryHandler {
  constructor(
    private authService: AuthenticationDomainService,
    private jwtTokenGenerator: JwtTokenGenerator,
  ) {}

  async execute(query: LoginUserQuery) {
    const user = await this.authService.validateCredentials(
      query.phoneNumber,
      query.password,
    );

    if (!user) {
      throw new Error('Invalid credentials');
    }

    const token = await this.jwtTokenGenerator.generate({
      sub: user.getId(),
      phoneNumber: user.getPhoneNumber(),
    });

    return {
      user: {
        id: user.getId(),
        phoneNumber: user.getPhoneNumber(),
      },
      token,
    };
  }
}
