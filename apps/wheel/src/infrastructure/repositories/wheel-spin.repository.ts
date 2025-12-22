import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { WheelSpin } from '../entities/wheel-spin.entity';
import { PrizeType } from '../../domain/enums/prize-type.enum';
import { IWheelSpinRepository } from '../../domain/repositories/wheel.repository.interface';

@Injectable()
export class WheelSpinRepository implements IWheelSpinRepository {
  constructor(
    @InjectRepository(WheelSpin)
    private readonly repo: Repository<WheelSpin>,
  ) {}

  async save(
    userId: string,
    prizeType: PrizeType,
    prizePayload: Record<string, any> | null,
  ): Promise<void> {
    const entity = this.repo.create({
      userId,
      prizeType,
      prizePayload,
    });
    await this.repo.save(entity);
  }

  async findByUser(userId: string, skip = 0, take = 50): Promise<any[]> {
    const rows = await this.repo.find({
      where: { userId },
      order: { createdAt: 'DESC' },
      skip,
      take,
    });

    return rows.map((spin) => ({
      id: spin.id,
      userId: spin.userId,
      prizeType: spin.prizeType,
      prizePayload: spin.prizePayload,
      createdAt: spin.createdAt,
    }));
  }
}
