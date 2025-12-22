import { Injectable, Inject } from '@nestjs/common';
import { Purchase, OrderStatus } from '@app/contracts';
import type { IOrderRepository } from '../repositories/order.repository.interface';
import { ORDER_REPOSITORY } from '../repositories/order.repository.interface';
import type { IPendingPointAwardRepository } from '../repositories/pending-point-award.repository.interface';
import { PENDING_POINT_AWARD_REPOSITORY } from '../repositories/pending-point-award.repository.interface';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class PurchaseDomainService {
  constructor(
    @Inject(ORDER_REPOSITORY)
    private readonly orderRepository: IOrderRepository,
    @Inject(PENDING_POINT_AWARD_REPOSITORY)
    private readonly pendingPointAwardRepository: IPendingPointAwardRepository,
  ) {}

  /**
   * Calculate points to earn based on purchase amount
   * - amount > 200,000 → 2 points
   * - amount > 100,000 → 1 point
   * - else → 0 points
   */
  private calculatePointsToEarn(amount: number): number {
    if (amount > 200000) return 2;
    if (amount > 100000) return 1;
    return 0;
  }

  async createOrder(userId: string, amount: number): Promise<Purchase> {
    const pointsToEarn = this.calculatePointsToEarn(amount);
    const paymentToken = uuidv4();

    return this.orderRepository.create({
      userId,
      amount,
      pointsToEarn,
      paymentToken,
    });
  }

  async getOrderById(orderId: string): Promise<Purchase | null> {
    return this.orderRepository.findById(orderId);
  }

  async getOrdersByUserId(userId: string): Promise<Purchase[]> {
    return this.orderRepository.findByUserId(userId);
  }

  async updateOrderStatus(orderId: string, status: OrderStatus): Promise<void> {
    await this.orderRepository.updateStatus(orderId, status);
  }

  async markPointsAwarded(orderId: string): Promise<void> {
    await this.orderRepository.markPointsAwarded(orderId);
  }

  async verifyPaymentToken(
    orderId: string,
    paymentToken: string,
  ): Promise<Purchase | null> {
    const order = await this.orderRepository.findById(orderId);

    if (!order || order.paymentToken !== paymentToken) {
      return null;
    }

    return order;
  }

  async createPendingPointAward(data: {
    userId: string;
    orderId: string;
    pointsAmount: number;
    purchaseAmount: number;
    lastError?: string;
  }): Promise<void> {
    await this.pendingPointAwardRepository.create(data);
  }

  async getPendingPointAwardsForRetry(limit: number) {
    return this.pendingPointAwardRepository.findPendingForRetry(limit);
  }

  async markPendingPointAwardCompleted(id: string, orderId: string): Promise<void> {
    await this.pendingPointAwardRepository.markCompleted(id);
    await this.orderRepository.markPointsAwarded(orderId);
    await this.pendingPointAwardRepository.delete(id);
  }

  async incrementPendingPointAwardRetry(
    id: string,
    error: string,
  ): Promise<void> {
    await this.pendingPointAwardRepository.incrementRetry(id, error);
  }
}
