import {
  Injectable,
  BadRequestException,
  UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import * as bcrypt from 'bcrypt';
import { randomBytes } from 'crypto';
import { User, RegisterUserDto, LoginUserDto } from '@app/contracts';

@Injectable()
export class AuthService {
  constructor(
    @InjectRepository(User)
    private userRepository: Repository<User>,
    private jwtService: JwtService,
  ) {}

  async register(dto: RegisterUserDto): Promise<{ user: any; token: string }> {
    // Check if user already exists
    const existingUser = await this.userRepository.findOne({
      where: { phoneNumber: dto.phoneNumber },
    });

    if (existingUser) {
      throw new BadRequestException('Phone number already registered');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(dto.password, 10);

    // Generate unique referral code
    const referralCode = this.generateReferralCode();

    // Create user
    const user = this.userRepository.create({
      phoneNumber: dto.phoneNumber,
      passwordHash: passwordHash,
      referralCode,
      usedReferralCode: dto.referralCode || undefined,
    });

    const savedUser = await this.userRepository.save(user);
    const createdUser = Array.isArray(savedUser) ? savedUser[0] : savedUser;

    if (!createdUser || !createdUser.id) {
      throw new BadRequestException('Failed to create user');
    }

    // Generate JWT token
    const token = this.jwtService.sign(
      { sub: createdUser.id, phoneNumber: createdUser.phoneNumber },
      { expiresIn: '7d' },
    );

    return {
      user: {
        id: createdUser.id,
        phoneNumber: createdUser.phoneNumber,
        referralCode: createdUser.referralCode,
      },
      token,
    };
  }

  async login(dto: LoginUserDto): Promise<{ user: any; token: string }> {
    const user = await this.userRepository.findOne({
      where: { phoneNumber: dto.phoneNumber },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const passwordMatch = await bcrypt.compare(dto.password, user.passwordHash);

    if (!passwordMatch) {
      throw new UnauthorizedException('Invalid credentials');
    }

    const token = this.jwtService.sign(
      { sub: user.id, phoneNumber: user.phoneNumber },
      { expiresIn: '7d' },
    );

    return {
      user: {
        id: user.id,
        phoneNumber: user.phoneNumber,
        referralCode: user.referralCode,
      },
      token,
    };
  }

  async validateToken(
    token: string,
  ): Promise<{ userId: string; phoneNumber: string }> {
    try {
      const decoded = this.jwtService.verify(token);
      return {
        userId: decoded.sub,
        phoneNumber: decoded.phoneNumber,
      };
    } catch (error) {
      throw new UnauthorizedException('Invalid token');
    }
  }

  private generateReferralCode(): string {
    return randomBytes(4).toString('hex').toUpperCase();
  }
}
