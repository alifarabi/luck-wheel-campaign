import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Purchase, OrderStatus } from '@app/contracts';
import { IOrderRepository } from '../../domain/repositories/order.repository.interface';

@Injectable()
export class OrderRepository implements IOrderRepository {
  constructor(
    @InjectRepository(Purchase)
    private readonly repository: Repository<Purchase>,
  ) {}

  async create(order: {
    userId: string;
    amount: number;
    pointsToEarn: number;
    paymentToken: string;
  }): Promise<Purchase> {
    const entity = this.repository.create(order);
    return this.repository.save(entity);
  }

  async findById(id: string): Promise<Purchase | null> {
    return this.repository.findOne({ where: { id } });
  }

  async findByPaymentToken(token: string): Promise<Purchase | null> {
    return this.repository.findOne({ where: { paymentToken: token } });
  }

  async updateStatus(id: string, status: OrderStatus): Promise<void> {
    await this.repository.update({ id }, { status });
  }

  async markPointsAwarded(id: string): Promise<void> {
    await this.repository.update({ id }, { pointsAwarded: true });
  }

  async findByUserId(userId: string): Promise<Purchase[]> {
    return this.repository.find({
      where: { userId },
      order: { createdAt: 'DESC' },
    });
  }
}
