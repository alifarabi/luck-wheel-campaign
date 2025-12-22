import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { PointsBalance } from '../entities/points-balance.entity';
import { IPointsBalanceRepository } from '../../domain/repositories/points-balance.repository.interface';

@Injectable()
export class PointsBalanceRepository implements IPointsBalanceRepository {
  constructor(
    @InjectRepository(PointsBalance)
    private readonly repo: Repository<PointsBalance>,
  ) {}

  async getBalance(userId: string): Promise<number> {
    const balance = await this.repo.findOne({ where: { userId } });
    return balance?.balance ?? 0;
  }

  async incrementBalance(userId: string, amount: number): Promise<number> {
    return this.repo.manager.transaction(async (manager) => {
      const repo = manager.getRepository(PointsBalance);

      let existing = await repo.findOne({ where: { userId } });
      if (!existing) {
        existing = repo.create({ userId, balance: 0 });
        await repo.save(existing);
      }

      await repo.increment({ userId }, 'balance', amount);
      const updated = await repo.findOne({ where: { userId } });
      return updated?.balance ?? 0;
    });
  }
}
