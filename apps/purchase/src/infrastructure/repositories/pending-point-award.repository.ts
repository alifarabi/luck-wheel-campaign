import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, LessThan } from 'typeorm';
import {
  PendingPointAward,
  PendingPointAwardStatus,
} from '../entities/pending-point-award.entity';
import { IPendingPointAwardRepository } from '../../domain/repositories/pending-point-award.repository.interface';

@Injectable()
export class PendingPointAwardRepository
  implements IPendingPointAwardRepository
{
  constructor(
    @InjectRepository(PendingPointAward)
    private readonly repository: Repository<PendingPointAward>,
  ) {}

  async create(data: {
    userId: string;
    orderId: string;
    pointsAmount: number;
    purchaseAmount: number;
    lastError?: string;
  }): Promise<PendingPointAward> {
    const entity = this.repository.create({
      ...data,
      status: PendingPointAwardStatus.PENDING,
      retriesCount: 0,
    });
    return this.repository.save(entity);
  }

  async findPendingForRetry(limit: number): Promise<PendingPointAward[]> {
    return this.repository.find({
      where: {
        status: PendingPointAwardStatus.PENDING,
        retriesCount: LessThan(10),
      },
      order: { createdAt: 'ASC' },
      take: limit,
    });
  }

  async markCompleted(id: string): Promise<void> {
    await this.repository.update(id, {
      status: PendingPointAwardStatus.COMPLETED,
      completedAt: new Date(),
    });
  }

  async incrementRetry(id: string, error: string): Promise<void> {
    const award = await this.repository.findOne({ where: { id } });
    if (!award) return;

    const newRetries = award.retriesCount + 1;
    const shouldFail = newRetries >= award.maxRetries;

    await this.repository.update(id, {
      retriesCount: newRetries,
      lastError: error,
      status: shouldFail
        ? PendingPointAwardStatus.FAILED
        : PendingPointAwardStatus.PENDING,
      updatedAt: new Date(),
    });
  }

  async markFailed(id: string): Promise<void> {
    await this.repository.update(id, {
      status: PendingPointAwardStatus.FAILED,
      updatedAt: new Date(),
    });
  }

  async findByOrderId(orderId: string): Promise<PendingPointAward | null> {
    return this.repository.findOne({ where: { orderId } });
  }

  async delete(id: string): Promise<void> {
    await this.repository.delete(id);
  }
}
