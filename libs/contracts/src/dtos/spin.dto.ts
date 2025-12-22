import { RewardType } from '../entities/reward.entity';

export class SpinWheelDto {
  userId: string;
}

export class SpinResponseDto {
  spinId: string;
  userId: string;
  rewardId: string;
  rewardType: RewardType;
  code: string;
  pointsUsed: number;
  remainingPoints: number;
}

export class RewardHistoryDto {
  userId: string;
  rewardId: string;
  rewardType: RewardType;
  code: string;
  wonAt: Date;
}
