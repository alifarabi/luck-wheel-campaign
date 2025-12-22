import {
  IsString,
  IsNotEmpty,
  MinLength,
  Matches,
  IsOptional,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RegisterUserDto {
  @ApiProperty({ example: '09123456789', description: 'User phone number' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^09\d{9}$/, {
    message: 'Phone number must be a valid Iranian mobile number',
  })
  phoneNumber: string;

  @ApiProperty({ example: 'SecurePass123!', description: 'User password' })
  @IsString()
  @IsNotEmpty()
  @MinLength(8, { message: 'Password must be at least 8 characters long' })
  password: string;

  @ApiProperty({
    required: false,
    example: 'ABC123',
    description: 'Referral code (optional)',
  })
  @IsString()
  @IsOptional()
  referralCode?: string;
}

export class LoginUserDto {
  @ApiProperty({ example: '09123456789', description: 'User phone number' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^09\d{9}$/, {
    message: 'Phone number must be a valid Iranian mobile number',
  })
  phoneNumber: string;

  @ApiProperty({ example: 'SecurePass123!', description: 'User password' })
  @IsString()
  @IsNotEmpty()
  password: string;
}

export class UserResponseDto {
  id: string;
  phoneNumber: string;
  referralCode: string;
  createdAt: Date;
}
