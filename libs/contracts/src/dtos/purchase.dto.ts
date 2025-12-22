import { IsNumber, IsPositive } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class PurchaseDto {
  @ApiProperty({ example: 50000, description: 'Purchase amount in Toman' })
  @IsNumber()
  @IsPositive({ message: 'Amount must be a positive number' })
  amount: number;
}

export class PurchaseResponseDto {
  purchaseId: string;
  userId: string;
  amount: number;
  pointsEarned: number;
  totalPoints: number;
  status: string;
}
