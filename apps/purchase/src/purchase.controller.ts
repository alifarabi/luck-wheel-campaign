import { Controller } from '@nestjs/common';
import { MessagePattern, Payload } from '@nestjs/microservices';
import { PurchaseService } from './purchase.service';
import { PurchaseDto } from '@app/contracts';

@Controller()
export class PurchaseController {
  constructor(private readonly purchaseService: PurchaseService) {}

  @MessagePattern({ cmd: 'createPurchase' })
  async createPurchase(@Payload() payload: { userId: string; amount: number }) {
    const dto: PurchaseDto = { amount: payload.amount };
    return this.purchaseService.createPurchase(dto, payload.userId);
  }

  @MessagePattern({ cmd: 'getPurchaseHistory' })
  async getPurchaseHistory(@Payload() data: { userId: string }) {
    return this.purchaseService.getPurchaseHistory(data.userId);
  }

  @MessagePattern({ cmd: 'completePurchase' })
  async completePurchase(@Payload() data: { purchaseId: string }) {
    return this.purchaseService.completePurchase(data.purchaseId);
  }

  @MessagePattern({ cmd: 'verifyPayment' })
  async verifyPayment(
    @Payload()
    data: {
      userId: string;
      orderId: string;
      transactionId: string;
      amount: number;
    },
  ) {
    // Implement payment verification logic
    return { success: true, message: 'Payment verified' };
  }
}
