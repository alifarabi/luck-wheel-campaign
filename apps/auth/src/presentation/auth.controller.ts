import {
  Controller,
  Post,
  Body,
  Headers,
  BadRequestException,
  ConflictException,
  Logger,
} from '@nestjs/common';
import { MessagePattern } from '@nestjs/microservices';
import {
  LoginUserQuery,
  LoginUserQueryHandler,
} from '../application/queries/login-user.query';
import {
  ValidateTokenQuery,
  ValidateTokenQueryHandler,
} from '../application/queries/validate-token.query';
import { RegisterUserDto, LoginUserDto } from '@app/contracts';
import {
  RegisterUserCommand,
  RegisterUserCommandHandler,
} from '../application/commands/register-user.command';

/**
 * Auth Controller - Presentation Layer
 * Handles HTTP requests and delegates to application layer
 */
@Controller()
export class AuthController {
  private readonly logger = new Logger(AuthController.name);

  constructor(
    private registerUserHandler: RegisterUserCommandHandler,
    private loginUserHandler: LoginUserQueryHandler,
    private validateTokenHandler: ValidateTokenQueryHandler,
  ) {}

  @Post('register')
  async register(@Body() dto: RegisterUserDto) {
    const command = new RegisterUserCommand(
      dto.phoneNumber,
      dto.password,
      dto.referralCode,
    );

    try {
      const result = await this.registerUserHandler.execute(command);
      return {
        user: result,
        message: 'User registered successfully',
      };
    } catch (error: any) {
      this.logger.error(error?.message ?? error);
      if (error?.message?.includes('Phone number already registered')) {
        throw new ConflictException(error.message);
      }
      throw new BadRequestException(error.message);
    }
  }

  @Post('login')
  async login(@Body() dto: LoginUserDto) {
    const query = new LoginUserQuery(dto.phoneNumber, dto.password);

    try {
      return await this.loginUserHandler.execute(query);
    } catch (error: any) {
      this.logger.warn(error?.message ?? error);
      throw new BadRequestException(error.message);
    }
  }

  @Post('validate')
  async validate(@Headers('authorization') authHeader: string) {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new BadRequestException('Missing or invalid authorization header');
    }

    const token = authHeader.slice(7);
    const query = new ValidateTokenQuery(token);

    try {
      return await this.validateTokenHandler.execute(query);
    } catch (error: any) {
      this.logger.warn('Token validation failed', error);
      throw new BadRequestException('Token validation failed');
    }
  }

  // NATS Message Patterns for microservice communication
  @MessagePattern({ cmd: 'register' })
  async handleRegister(dto: RegisterUserDto) {
    this.logger.debug('🔵 Auth service received register request:', JSON.stringify(dto));
    return this.register(dto);
  }

  @MessagePattern({ cmd: 'login' })
  async handleLogin(dto: LoginUserDto) {
    this.logger.debug('🔵 Auth service received login request:', JSON.stringify(dto));
    return this.login(dto);
  }

  @MessagePattern({ cmd: 'validate' })
  async handleValidate({ token }: { token: string }) {
    const query = new ValidateTokenQuery(token);
    try {
      return await this.validateTokenHandler.execute(query);
    } catch (error) {
      this.logger.warn('Token validation failed (message pattern)', error);
      return { valid: false };
    }
  }
}
