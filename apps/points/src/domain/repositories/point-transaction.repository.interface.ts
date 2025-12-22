import { PointReason } from '../../infrastructure/entities/point-transaction.entity';

export interface PointTransactionRecord {
  id?: string;
  userId: string;
  amount: number;
  reason: PointReason;
  metadata?: Record<string, any> | null;
  correlationId?: string | null;
  createdAt?: Date;
}

export interface IPointTransactionRepository {
  existsByCorrelationId(correlationId: string): Promise<boolean>;
  create(record: PointTransactionRecord): Promise<void>;
  findByUser(
    userId: string,
    options: { skip?: number; take?: number },
  ): Promise<PointTransactionRecord[]>;
}

export const POINT_TRANSACTION_REPOSITORY = Symbol('IPointTransactionRepository');
