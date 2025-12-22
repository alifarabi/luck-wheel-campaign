import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { PointsDomainService } from '../domain/services/points.domain-service';
import { PointReason } from '../infrastructure/entities/point-transaction.entity';
import {
  PointTransactionResponseDto,
  PointsBalanceResponseDto,
} from './dto/points.dto';

// Controller uses MessagePattern for NATS (cmd) communication with gateway
@Controller()
export class PointsController {
  constructor(private readonly points: PointsDomainService) {}

  @MessagePattern({ cmd: 'getMe' })
  async getMe(
    @Payload() payload: { userId: string },
  ): Promise<PointsBalanceResponseDto> {
    if (!payload?.userId) {
      throw new Error('userId is required');
    }
    const balance = await this.points.getBalance(payload.userId);

    return {
      userId: payload.userId,
      balance,
      asOf: new Date().toISOString(),
    };
  }

  @MessagePattern({ cmd: 'getHistory' })
  async getHistory(
    @Payload() payload: { userId: string; skip?: string; take?: string },
  ): Promise<{
    userId: string;
    items: PointTransactionResponseDto[];
    pagination: { skip: number; take: number };
  }> {
    if (!payload?.userId) {
      throw new Error('userId is required');
    }

    const skipNumRaw = Number.isFinite(Number(payload.skip))
      ? Number(payload.skip)
      : 0;
    const skipNum = Math.max(0, skipNumRaw);
    const takeNumRaw = Number.isFinite(Number(payload.take))
      ? Number(payload.take)
      : 50;
    const takeNum = Math.min(Math.max(takeNumRaw, 1), 200);

    const history = await this.points.getHistory(
      payload.userId,
      skipNum,
      takeNum,
    );

    return {
      userId: payload.userId,
      items: history.map(this.toTransactionDto),
      pagination: { skip: skipNum, take: takeNum },
    };
  }

  /**
   * ========================================================
   * SAGA 3: WHEEL SPIN + POINT DEDUCTION + REWARD (MINI-ORCHESTRATION)
   * ========================================================
   * Points Service Participant
   * 
   * This handler is called synchronously by Wheel service (orchestrator)
   * before a wheel spin is executed.
   * 
   * Responsibilities:
   *   - Check if user has sufficient points
   *   - Deduct requested amount (typically 1 for wheel spin)
   *   - Return success/failure with updated balance or error message
   * 
   * The synchronous request/response pattern allows Wheel service to
   * abort the spin if the user lacks sufficient points.
   * 
   * See also:
   *   - apps/wheel/src/domain/services/wheel.domain-service.ts (orchestrator)
   * ========================================================
   */
  @MessagePattern({ cmd: 'deductPoints' })
  async deductPoints(
    @Payload() payload: { userId: string; amount: number; reason?: string },
  ): Promise<{ success: boolean; newBalance?: number; error?: string }> {
    if (!payload?.userId || !Number.isFinite(payload.amount)) {
      return { success: false, error: 'userId and amount are required' };
    }

    try {
      const balance = await this.points.getBalance(payload.userId);

      if (balance < payload.amount) {
        return {
          success: false,
          error: `Insufficient points: ${balance} available, ${payload.amount} required`,
        };
      }

      const reason =
        (payload.reason && PointReason[payload.reason]) ||
        PointReason.MANUAL_ADJUSTMENT;

      await this.points.deductPoints(payload.userId, payload.amount, reason);

      const newBalance = await this.points.getBalance(payload.userId);
      return { success: true, newBalance };
    } catch (error) {
      return { success: false, error: error?.message || 'Unknown error' };
    }
  }

  /**
   * ========================================================
   * SAGA 2: PURCHASE + MOCK PAYMENT + POINTS (ORCHESTRATION)
   * ========================================================
   * Points Service Participant
   * 
   * This handler is called synchronously by Purchase service (orchestrator)
   * after a successful payment verification.
   * 
   * Responsibilities:
   *   - Add points based on purchase amount
   *   - Use orderId as correlationId for idempotency
   *   - Return both addedPoints and totalPoints to orchestrator
   * 
   * The synchronous request/response pattern allows Purchase service
   * to return the updated points balance to the user immediately.
   * 
   * See also:
   *   - apps/purchase/src/presentation/purchase.controller.ts (orchestrator)
   * ========================================================
   */
  @MessagePattern({ cmd: 'points.addForPurchase' })
  async addForPurchase(
    @Payload()
    payload: {
      userId: string;
      amount: number;
      reason?: string;
      metadata?: Record<string, any>;
    },
  ): Promise<{ addedPoints: number; totalPoints: number }> {
    if (!payload?.userId || !Number.isFinite(payload.amount)) {
      throw new Error('userId and amount are required');
    }

    if (payload.amount <= 0) {
      throw new Error('Amount must be positive');
    }

    const reason = PointReason.PURCHASE;

    // Use orderId as correlationId for idempotency
    const correlationId = payload.metadata?.orderId
      ? `purchase:${payload.metadata.orderId}`
      : undefined;

    await this.points.addPoints(
      payload.userId,
      payload.amount,
      reason,
      payload.metadata ?? null,
      correlationId,
    );

    const totalPoints = await this.points.getBalance(payload.userId);

    return {
      addedPoints: payload.amount,
      totalPoints,
    };
  }

  private toTransactionDto = (tx: any): PointTransactionResponseDto => ({
    id: tx.id || '',
    userId: tx.userId,
    amount: tx.amount,
    reason: tx.reason,
    metadata: tx.metadata ?? null,
    correlationId: tx.correlationId ?? null,
    createdAt: (tx.createdAt ?? new Date()).toISOString(),
  });
}
