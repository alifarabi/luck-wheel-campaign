import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { JwtTokenValidator } from '../../application/queries/validate-token.query';

/**
 * JWT Token Validator implementation
 * Adapts NestJS JWT service to domain interface
 */
@Injectable()
export class JwtTokenValidatorAdapter implements JwtTokenValidator {
  constructor(private jwtService: JwtService) {}

  async validate(token: string): Promise<any> {
    try {
      return await this.jwtService.verifyAsync(token);
    } catch (error) {
      return null;
    }
  }
}
