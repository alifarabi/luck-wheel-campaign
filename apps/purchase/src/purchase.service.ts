import { Injectable, BadRequestException, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { Repository } from 'typeorm';
import { InjectRepository } from '@nestjs/typeorm';
import {
  Purchase,
  OrderStatus,
  PurchaseDto,
  PurchaseResponseDto,
  NATS_EVENTS,
} from '@app/contracts';
import { firstValueFrom } from 'rxjs';
import { v4 as uuidv4 } from 'uuid';

const POINT_THRESHOLDS = {
  100000: 1,
  200000: 2,
};

@Injectable()
export class PurchaseService {
  constructor(
    @InjectRepository(Purchase)
    private purchaseRepository: Repository<Purchase>,
    @Inject('NATS_SERVICE')
    private natsClient: ClientProxy,
  ) {}

  calculatePoints(amount: number): number {
    if (amount >= 200000) {
      return 2;
    }
    if (amount >= 100000) {
      return 1;
    }
    return 0;
  }

  async createPurchase(
    dto: PurchaseDto,
    userId: string,
  ): Promise<PurchaseResponseDto> {
    if (dto.amount <= 0) {
      throw new BadRequestException('Invalid amount');
    }

    const pointsEarned = this.calculatePoints(dto.amount);

    const purchase = this.purchaseRepository.create({
      userId: userId,
      amount: dto.amount,
      pointsToEarn: pointsEarned,
      status: OrderStatus.PAID,
      paymentToken: uuidv4(),
    });

    const savedPurchase = await this.purchaseRepository.save(purchase);

    // Publish event for points to be added
    this.natsClient.emit(NATS_EVENTS.PURCHASE_COMPLETED, {
      purchaseId: savedPurchase.id,
      userId: userId,
      amount: dto.amount,
      pointsEarned,
      timestamp: new Date(),
    });

    // Points will be automatically added by Points service listening to PURCHASE_COMPLETED event
    // No need to manually add points here anymore

    return {
      purchaseId: savedPurchase.id,
      userId: userId,
      amount: dto.amount,
      pointsEarned,
      totalPoints: 0, // Will be updated by points service
      status: savedPurchase.status,
    };
  }

  async getPurchaseHistory(userId: string): Promise<Purchase[]> {
    return this.purchaseRepository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }

  async completePurchase(purchaseId: string): Promise<Purchase> {
    const purchase = await this.purchaseRepository.findOne({
      where: { id: purchaseId },
    });

    if (!purchase) {
      throw new BadRequestException('Purchase not found');
    }

    if (purchase.status !== OrderStatus.PENDING_PAYMENT) {
      throw new BadRequestException('Purchase already processed');
    }

    purchase.status = OrderStatus.PAID;
    return this.purchaseRepository.save(purchase);
  }
}
