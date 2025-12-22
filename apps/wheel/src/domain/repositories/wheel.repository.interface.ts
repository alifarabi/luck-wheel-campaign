import { PrizeType } from '../enums/prize-type.enum';

export interface IWheelSpinRepository {
  save(userId: string, prizeType: PrizeType, prizePayload: Record<string, any> | null): Promise<void>;
  findByUser(userId: string, skip?: number, take?: number): Promise<any[]>;
}

export interface IUserRewardRepository {
  findWonNonLotteryPrizes(userId: string): Promise<PrizeType[]>;
  recordReward(userId: string, prizeType: PrizeType): Promise<void>;
  getLotteryChanceCount(userId: string): Promise<number>;
}

export const WHEEL_SPIN_REPOSITORY = Symbol('IWheelSpinRepository');
export const USER_REWARD_REPOSITORY = Symbol('IUserRewardRepository');
