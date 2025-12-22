export class CreateOrderDto {
  amount: number;
  description?: string;
}

export class VerifyPaymentDto {
  orderId: string;
  paymentToken: string;
}

export class CreateOrderResponseDto {
  orderId: string;
  amount: number;
  pointsToEarn: number;
  checkoutUrl: string;
}

export class VerifyPaymentResponseDto {
  orderId: string;
  status: string;
  amount: number;
  pointsFromThisPurchase: number;
  totalPoints?: number;
}
