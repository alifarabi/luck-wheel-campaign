import { Injectable } from '@nestjs/common';

/**
 * Validate Token Query
 */
export class ValidateTokenQuery {
  constructor(readonly token: string) {}
}

/**
 * JWT Token Validator interface
 */
export interface JwtTokenValidator {
  validate(token: string): Promise<any>;
}

/**
 * Validate Token Query Handler
 */
@Injectable()
export class ValidateTokenQueryHandler {
  constructor(private jwtTokenValidator: JwtTokenValidator) {}

  async execute(query: ValidateTokenQuery) {
    const payload = await this.jwtTokenValidator.validate(query.token);

    if (!payload) {
      throw new Error('Invalid token');
    }

    return {
      valid: true,
      userId: payload.sub,
      phoneNumber: payload.phoneNumber,
    };
  }
}
