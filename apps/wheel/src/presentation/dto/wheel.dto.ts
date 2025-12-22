import { PrizeType } from '../../domain/enums/prize-type.enum';

export class WheelSpinResponseDto {
  prizeType: PrizeType;
  prizeName: string;
  prizePayload: Record<string, any> | null;
  timestamp: string;
}

export class WheelHistoryItemDto {
  id: string;
  prizeType: PrizeType;
  prizePayload: Record<string, any> | null;
  createdAt: string;
}

export class WheelHistoryResponseDto {
  userId: string;
  items: WheelHistoryItemDto[];
  pagination: { skip: number; take: number };
}
