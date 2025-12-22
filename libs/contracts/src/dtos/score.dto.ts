import {
  IsString,
  IsNotEmpty,
  IsNumber,
  IsPositive,
  IsEnum,
} from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class AddPointsDto {
  @ApiProperty({ example: 'uuid-123', description: 'User ID' })
  @IsString()
  @IsNotEmpty()
  userId: string;

  @ApiProperty({ example: 10, description: 'Points to add' })
  @IsNumber()
  @IsPositive()
  points: number;

  @ApiProperty({
    enum: ['registration', 'referral', 'purchase'],
    example: 'purchase',
  })
  @IsEnum(['registration', 'referral', 'purchase'])
  type: 'registration' | 'referral' | 'purchase';

  @ApiProperty({
    example: 'Points from purchase',
    description: 'Transaction description',
  })
  @IsString()
  @IsNotEmpty()
  description: string;
}

export class ScoreResponseDto {
  userId: string;
  balance: number;
  transactionHistory: {
    type: string;
    amount: number;
    description: string;
    timestamp: Date;
  }[];
}
