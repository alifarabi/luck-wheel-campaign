import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { UserReward } from '../entities/user-reward.entity';
import { PrizeType, PRIZE_METADATA } from '../../domain/enums/prize-type.enum';
import { IUserRewardRepository } from '../../domain/repositories/wheel.repository.interface';

@Injectable()
export class UserRewardRepository implements IUserRewardRepository {
  constructor(
    @InjectRepository(UserReward)
    private readonly repo: Repository<UserReward>,
  ) {}

  async findWonNonLotteryPrizes(userId: string): Promise<PrizeType[]> {
    const rewards = await this.repo.find({ where: { userId } });

    return rewards
      .filter((r) => {
        const metadata = PRIZE_METADATA[r.prizeType];
        return metadata && !metadata.isLottery;
      })
      .map((r) => r.prizeType);
  }

  async recordReward(userId: string, prizeType: PrizeType): Promise<void> {
    const metadata = PRIZE_METADATA[prizeType];

    if (metadata.isLottery) {
      // For lottery prizes, increment count or create new record
      const existing = await this.repo.findOne({
        where: { userId, prizeType },
      });

      if (existing) {
        await this.repo.increment({ userId, prizeType }, 'count', this.getLotteryCount(prizeType));
      } else {
        const entity = this.repo.create({
          userId,
          prizeType,
          count: this.getLotteryCount(prizeType),
        });
        await this.repo.save(entity);
      }
    } else {
      // For non-lottery prizes, try to insert (unique constraint will prevent duplicates)
      try {
        const entity = this.repo.create({ userId, prizeType, count: 1 });
        await this.repo.save(entity);
      } catch (err) {
        // Unique constraint violation - user already won this prize
        // This should not happen if wheel logic is correct, but handle gracefully
        throw new Error(`User ${userId} already won ${prizeType}`);
      }
    }
  }

  async getLotteryChanceCount(userId: string): Promise<number> {
    const lottery1x = await this.repo.findOne({
      where: { userId, prizeType: PrizeType.LOTTERY_1X },
    });
    const lottery3x = await this.repo.findOne({
      where: { userId, prizeType: PrizeType.LOTTERY_3X },
    });

    let total = 0;
    if (lottery1x) total += lottery1x.count;
    if (lottery3x) total += lottery3x.count * 3;

    return total;
  }

  private getLotteryCount(prizeType: PrizeType): number {
    if (prizeType === PrizeType.LOTTERY_1X) return 1;
    if (prizeType === PrizeType.LOTTERY_3X) return 3;
    return 1;
  }
}
