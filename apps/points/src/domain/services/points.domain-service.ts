import { Injectable, Inject } from '@nestjs/common';
import {
  type IPointTransactionRepository,
  POINT_TRANSACTION_REPOSITORY,
} from '../repositories/point-transaction.repository.interface';
import {
  type IPointsBalanceRepository,
  POINTS_BALANCE_REPOSITORY,
} from '../repositories/points-balance.repository.interface';
import { PointReason } from '../../infrastructure/entities/point-transaction.entity';

@Injectable()
export class PointsDomainService {
  constructor(
    @Inject(POINT_TRANSACTION_REPOSITORY)
    private readonly transactions: IPointTransactionRepository,
    @Inject(POINTS_BALANCE_REPOSITORY)
    private readonly balances: IPointsBalanceRepository,
  ) {}

  async addPoints(
    userId: string,
    amount: number,
    reason: PointReason,
    metadata: Record<string, any> | null = null,
    correlationId?: string,
  ): Promise<void> {
    if (amount <= 0) {
      throw new Error('Amount must be positive for addPoints');
    }

    if (correlationId) {
      const exists =
        await this.transactions.existsByCorrelationId(correlationId);
      if (exists) {
        return; // idempotent
      }
    }

    await this.transactions.create({
      userId,
      amount,
      reason,
      metadata,
      correlationId: correlationId ?? null,
    });

    await this.balances.incrementBalance(userId, amount);
  }

  async deductPoints(
    userId: string,
    amount: number,
    reason: PointReason,
    metadata: Record<string, any> | null = null,
    correlationId?: string,
  ): Promise<void> {
    if (amount <= 0) {
      throw new Error('Amount must be positive for deductPoints');
    }

    if (correlationId) {
      const exists =
        await this.transactions.existsByCorrelationId(correlationId);
      if (exists) {
        return; // idempotent
      }
    }

    const negAmount = -Math.abs(amount);

    await this.transactions.create({
      userId,
      amount: negAmount,
      reason,
      metadata,
      correlationId: correlationId ?? null,
    });

    await this.balances.incrementBalance(userId, negAmount);
  }

  async getBalance(userId: string): Promise<number> {
    return this.balances.getBalance(userId);
  }

  async getHistory(userId: string, skip = 0, take = 50) {
    return this.transactions.findByUser(userId, { skip, take });
  }
}
