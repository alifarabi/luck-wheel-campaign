import { Purchase, OrderStatus } from '@app/contracts';

export const ORDER_REPOSITORY = 'ORDER_REPOSITORY';

export interface IOrderRepository {
  create(order: {
    userId: string;
    amount: number;
    pointsToEarn: number;
    paymentToken: string;
  }): Promise<Purchase>;

  findById(id: string): Promise<Purchase | null>;
  findByPaymentToken(token: string): Promise<Purchase | null>;
  updateStatus(id: string, status: OrderStatus): Promise<void>;
  markPointsAwarded(id: string): Promise<void>;
  findByUserId(userId: string): Promise<Purchase[]>;
}
