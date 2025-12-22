import { PendingPointAward, PendingPointAwardStatus } from '../../infrastructure/entities/pending-point-award.entity';

export const PENDING_POINT_AWARD_REPOSITORY = 'PENDING_POINT_AWARD_REPOSITORY';

export interface IPendingPointAwardRepository {
  create(data: {
    userId: string;
    orderId: string;
    pointsAmount: number;
    purchaseAmount: number;
    lastError?: string;
  }): Promise<PendingPointAward>;

  findPendingForRetry(limit: number): Promise<PendingPointAward[]>;

  markCompleted(id: string): Promise<void>;

  incrementRetry(id: string, error: string): Promise<void>;

  markFailed(id: string): Promise<void>;

  findByOrderId(orderId: string): Promise<PendingPointAward | null>;

  delete(id: string): Promise<void>;
}
