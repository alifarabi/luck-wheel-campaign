import { Injectable, Inject, BadRequestException } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom } from 'rxjs';
import { PrizeType, PRIZE_METADATA } from '../enums/prize-type.enum';
import {
  WHEEL_SPIN_REPOSITORY,
  USER_REWARD_REPOSITORY,
  type IWheelSpinRepository,
  type IUserRewardRepository,
} from '../repositories/wheel.repository.interface';

export interface WheelSpinResult {
  prizeType: PrizeType;
  prizeName: string;
  prizePayload: Record<string, any> | null;
}

/**
 * ========================================================
 * SAGA 3: WHEEL SPIN + POINT DEDUCTION + REWARD (MINI-ORCHESTRATION)
 * ========================================================
 * Wheel Service as Saga Orchestrator
 *
 * Saga Pattern: MINI-ORCHESTRATION (Lightweight Coordination)
 * Orchestrator: Wheel Service (this service)
 * Participants:
 *   1. Wheel Service (orchestrator) - Manages spin lifecycle
 *   2. Points Service - Deducts 1 point before spin
 *
 * Flow:
 *   Step 1: Deduct 1 point from Points service (synchronous call)
 *   Step 2: If deduction fails (insufficient points), abort and return error
 *   Step 3: Load user's already-won non-lottery prizes
 *   Step 4: Compute eligible prizes based on user history
 *   Step 5: Weighted random selection of prize
 *   Step 6: Generate prize payload (coupon codes, etc.)
 *   Step 7: Persist WheelSpin and UserReward
 *
 * Orchestration Benefits:
 *   - Wheel service controls the sequence (points first, then prize)
 *   - Can abort spin if user lacks points (pre-condition check)
 *   - Synchronous call ensures atomic operation
 *
 * Compensation Pattern (TODO):
 *   - If prize generation/persistence fails after point deduction,
 *     consider implementing compensation to refund the 1 point.
 *   - Current implementation logs error but doesn't compensate.
 *
 * Idempotency:
 *   - Points deduction can use correlationId if implemented
 *   - Prize selection is not idempotent (each spin is unique)
 *
 * See also:
 *   - apps/points/src/presentation/points.controller.ts (deductPoints)
 *   - apps/wheel/src/presentation/wheel.controller.ts (entry point)
 * ========================================================
 */
@Injectable()
export class WheelDomainService {
  private readonly PRIZE_TYPES = Object.values(PrizeType);
  private readonly BASE_WEIGHTS: Record<PrizeType, number> = {
    [PrizeType.HABL_20_DISCOUNT]: 1,
    [PrizeType.HABL_50_DISCOUNT]: 0.8,
    [PrizeType.LOTTERY_1X]: 2.5,
    [PrizeType.LOTTERY_3X]: 1.5,
    [PrizeType.CASH_2M]: 0.2,
    [PrizeType.DIGIKALA_30_DISCOUNT]: 1.5,
    [PrizeType.TALASI_30_DISCOUNT]: 1.5,
  };

  constructor(
    @Inject(WHEEL_SPIN_REPOSITORY)
    private readonly spinRepository: IWheelSpinRepository,
    @Inject(USER_REWARD_REPOSITORY)
    private readonly rewardRepository: IUserRewardRepository,
    @Inject('POINTS_SERVICE') private readonly pointsService: ClientProxy,
  ) {}

  /**
   * Execute a wheel spin for the given user.
   *
   * SAGA 3 - Main Orchestration Method
   *
   * This method orchestrates the entire wheel spin saga:
   * 1. Deduct 1 point from Points service (synchronous)
   * 2. Load user's already-won non-lottery prizes
   * 3. Compute eligible prizes (exclude won non-lottery prizes)
   * 4. Weighted random selection
   * 5. Generate prize payload (coupon codes for discounts)
   * 6. Persist WheelSpin and UserReward
   * 7. Return result
   *
   * If step 1 fails (insufficient points), the saga aborts immediately.
   */
  async executeSpins(userId: string): Promise<WheelSpinResult> {
    // SAGA 3 - SAGA 3 - Step 1: Deduct 1 point from Points service (synchronous)
    await this.deductPoint(userId);

    // SAGA 3 - Step 2: Load already-won non-lottery prizes
    const wonNonLotteryPrizes =
      await this.rewardRepository.findWonNonLotteryPrizes(userId);

    // SAGA 3 - Step 3: Determine eligible prizes
    const eligiblePrizes = this.computeEligiblePrizes(wonNonLotteryPrizes);

    // SAGA 3 - Step 4: Weighted random selection
    const selectedPrize = this.selectPrizeByWeight(eligiblePrizes);

    // SAGA 3 - Step 5: Generate prize payload
    const prizePayload = this.generatePrizePayload(selectedPrize);

    // SAGA 3 - Step 6: Persist spin and reward
    await this.spinRepository.save(userId, selectedPrize, prizePayload);
    await this.rewardRepository.recordReward(userId, selectedPrize);

    // SAGA 3 - Step 7: Return result
    return {
      prizeType: selectedPrize,
      prizeName: PRIZE_METADATA[selectedPrize].name,
      prizePayload,
    };
  }

  /**
   * Get spin history for a user
   */
  async getHistory(userId: string, skip = 0, take = 50): Promise<any[]> {
    return this.spinRepository.findByUser(userId, skip, take);
  }

  /**
   * Private helper: deduct 1 point from Points service
   */
  private async deductPoint(userId: string): Promise<void> {
    try {
      const result = await firstValueFrom(
        this.pointsService.send(
          { cmd: 'deductPoints' },
          { userId, amount: 1, reason: 'SPIN' },
        ),
      );

      if (!result || !result.success) {
        const errorMsg =
          result?.error || 'Insufficient points or unknown error';
        throw new BadRequestException(errorMsg);
      }
    } catch (error) {
      if (error instanceof BadRequestException) {
        throw error;
      }
      // Handle NATS timeout or connection errors
      throw new BadRequestException(
        `Points service unavailable: ${error?.message || 'unknown error'}`,
      );
    }
  }

  /**
   * Determine which prizes are eligible for this spin.
   * - Lottery prizes are always eligible.
   * - Non-lottery prizes are eligible only if not already won by the user.
   */
  private computeEligiblePrizes(wonNonLotteryPrizes: PrizeType[]): PrizeType[] {
    return this.PRIZE_TYPES.filter((prizeType) => {
      const metadata = PRIZE_METADATA[prizeType];

      if (metadata.isLottery) {
        return true; // Always eligible
      }

      // Non-lottery: only if not already won
      return !wonNonLotteryPrizes.includes(prizeType);
    });
  }

  /**
   * Select a prize based on weighted randomization.
   * Normalize weights over eligible prizes and pick one randomly.
   */
  private selectPrizeByWeight(eligiblePrizes: PrizeType[]): PrizeType {
    if (eligiblePrizes.length === 0) {
      throw new Error('No eligible prizes available');
    }

    // Compute total weight
    const totalWeight = eligiblePrizes.reduce(
      (sum, prize) => sum + this.BASE_WEIGHTS[prize],
      0,
    );

    // Weighted random selection
    let random = Math.random() * totalWeight;

    for (const prize of eligiblePrizes) {
      const weight = this.BASE_WEIGHTS[prize];
      if (random <= weight) {
        return prize;
      }
      random -= weight;
    }

    // Fallback (should not reach here)
    return eligiblePrizes[eligiblePrizes.length - 1];
  }

  /**
   * Generate prize payload (coupon codes for discounts, metadata, etc.)
   */
  private generatePrizePayload(
    prizeType: PrizeType,
  ): Record<string, any> | null {
    const couponCode = this.generateCouponCode(prizeType);

    switch (prizeType) {
      case PrizeType.HABL_20_DISCOUNT:
        return { couponCode, discount: '20%' };
      case PrizeType.HABL_50_DISCOUNT:
        return { couponCode, discount: '50%' };
      case PrizeType.DIGIKALA_30_DISCOUNT:
        return { couponCode, discount: '30%' };
      case PrizeType.TALASI_30_DISCOUNT:
        return { couponCode, discount: '30%' };
      case PrizeType.CASH_2M:
        return { amount: 2000000, currency: 'toman' };
      case PrizeType.LOTTERY_1X:
        return { chances: 1 };
      case PrizeType.LOTTERY_3X:
        return { chances: 3 };
      default:
        return null;
    }
  }

  /**
   * Generate a fake coupon code for testing/demo purposes.
   */
  private generateCouponCode(prizeType: PrizeType): string {
    const prefix = prizeType.substring(0, 5).toUpperCase();
    const random = Math.random().toString(36).substring(2, 8).toUpperCase();
    return `${prefix}-${random}`;
  }
}
