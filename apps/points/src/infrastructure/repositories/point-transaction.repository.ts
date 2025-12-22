import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PointTransaction } from '../entities/point-transaction.entity';
import {
  IPointTransactionRepository,
  PointTransactionRecord,
} from '../../domain/repositories/point-transaction.repository.interface';

@Injectable()
export class PointTransactionRepository implements IPointTransactionRepository {
  constructor(
    @InjectRepository(PointTransaction)
    private readonly repo: Repository<PointTransaction>,
  ) {}

  async existsByCorrelationId(correlationId: string): Promise<boolean> {
    if (!correlationId) {
      return false;
    }
    const existing = await this.repo.findOne({ where: { correlationId } });
    return !!existing;
  }

  async create(record: PointTransactionRecord): Promise<void> {
    const entity = this.repo.create({
      userId: record.userId,
      amount: record.amount,
      reason: record.reason,
      metadata: record.metadata ?? null,
      correlationId: record.correlationId ?? null,
      createdAt: record.createdAt,
    });

    await this.repo.save(entity);
  }

  async findByUser(
    userId: string,
    options: { skip?: number; take?: number },
  ): Promise<PointTransactionRecord[]> {
    const take = options?.take ?? 50;
    const skip = options?.skip ?? 0;

    const rows = await this.repo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      skip,
      take,
    });

    return rows.map((tx) => ({
      id: tx.id,
      userId: tx.userId,
      amount: tx.amount,
      reason: tx.reason,
      metadata: tx.metadata,
      correlationId: tx.correlationId,
      createdAt: tx.createdAt,
    }));
  }
}
