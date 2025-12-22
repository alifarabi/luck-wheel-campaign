import { Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { JwtTokenGenerator } from '../../application/queries/login-user.query';

/**
 * JWT Token Generator implementation
 * Adapts NestJS JWT service to domain interface
 */
@Injectable()
export class JwtTokenGeneratorAdapter implements JwtTokenGenerator {
  constructor(private jwtService: JwtService) {}

  async generate(payload: {
    sub: string;
    phoneNumber: string;
  }): Promise<string> {
    return this.jwtService.sign(payload, { expiresIn: '7d' });
  }
}
