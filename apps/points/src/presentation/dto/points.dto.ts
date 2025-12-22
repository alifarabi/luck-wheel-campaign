import { PointReason } from '../../infrastructure/entities/point-transaction.entity';

export interface PointsBalanceResponseDto {
  userId: string;
  balance: number;
  asOf: string;
}

export interface PointTransactionResponseDto {
  id: string;
  userId: string;
  amount: number;
  reason: PointReason;
  metadata: Record<string, any> | null;
  correlationId: string | null;
  createdAt: string;
}
