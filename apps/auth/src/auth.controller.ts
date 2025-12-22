import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { AuthService } from './auth.service';
import { RegisterUserDto, LoginUserDto } from '@app/contracts';

@Controller()
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @MessagePattern({ cmd: 'register' })
  async register(@Payload() dto: RegisterUserDto) {
    return this.authService.register(dto);
  }

  @MessagePattern({ cmd: 'login' })
  async login(@Payload() dto: LoginUserDto) {
    return this.authService.login(dto);
  }

  @MessagePattern({ cmd: 'validate' })
  async validateToken(@Payload() data: { token: string }) {
    return this.authService.validateToken(data.token);
  }
}
