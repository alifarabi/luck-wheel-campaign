import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { WheelDomainService } from '../domain/services/wheel.domain-service';
import { WheelSpinResponseDto, WheelHistoryResponseDto } from './dto/wheel.dto';

@Controller()
export class WheelController {
  constructor(private readonly wheelService: WheelDomainService) {}

  @MessagePattern({ cmd: 'wheel.spin' })
  async spin(
    @Payload() payload: { userId: string },
  ): Promise<WheelSpinResponseDto | { error: string; statusCode: number }> {
    if (!payload?.userId) {
      return { error: 'userId is required', statusCode: 400 };
    }

    try {
      const result = await this.wheelService.executeSpins(payload.userId);

      return {
        prizeType: result.prizeType,
        prizeName: result.prizeName,
        prizePayload: result.prizePayload,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      // Return structured error for gateway to handle
      return {
        error: error?.message || 'Failed to spin wheel',
        statusCode: error?.status || 400,
      };
    }
  }

  @MessagePattern({ cmd: 'wheel.history' })
  async getHistory(
    @Payload() payload: { userId: string; skip?: string; take?: string },
  ): Promise<WheelHistoryResponseDto> {
    if (!payload?.userId) {
      throw new Error('userId is required');
    }

    const skipNum = Math.max(
      0,
      Number.isFinite(Number(payload.skip)) ? Number(payload.skip) : 0,
    );
    const takeNumRaw = Number.isFinite(Number(payload.take))
      ? Number(payload.take)
      : 50;
    const takeNum = Math.min(Math.max(takeNumRaw, 1), 200);

    const spins = await this.wheelService.getHistory(
      payload.userId,
      skipNum,
      takeNum,
    );

    return {
      userId: payload.userId,
      items: spins.map((spin) => ({
        id: spin.id,
        prizeType: spin.prizeType,
        prizePayload: spin.prizePayload,
        createdAt: (spin.createdAt ?? new Date()).toISOString(),
      })),
      pagination: { skip: skipNum, take: takeNum },
    };
  }
}
