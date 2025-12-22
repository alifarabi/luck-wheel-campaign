import { Controller, Inject } from '@nestjs/common';
import { MessagePattern, Payload, ClientProxy } from '@nestjs/microservices';
import { PurchaseDomainService } from '../domain/services/purchase.domain-service';
import { OrderStatus } from '@app/contracts';
import {
  CreateOrderResponseDto,
  VerifyPaymentResponseDto,
} from '../application/commands/purchase.dto';
import { firstValueFrom, timeout, retry, catchError } from 'rxjs';

/**
 * ========================================================
 * SAGA 2: PURCHASE + MOCK PAYMENT + POINTS (ORCHESTRATION WITH COMPENSATION)
 * ========================================================
 * Purchase Service as Saga Orchestrator
 *
 * Saga Pattern: ORCHESTRATION (Centralized Coordination with Retry & Compensation)
 * Orchestrator: Purchase Service (this service)
 * Participants:
 *   1. Purchase Service (orchestrator) - Manages order lifecycle
 *   2. Points Service - Awards points for successful purchases
 *
 * Flow:
 *   Step 1 (createOrder): Create order with PENDING_PAYMENT status
 *   Step 2 (verifyPayment): Verify payment token and update status to PAID
 *   Step 3 (awardPoints): Call Points service with retry (3 attempts, exponential backoff)
 *   Step 4 (compensation): If Points fails permanently, save to pending_point_awards for background retry
 *   Step 5 (failure path): If payment failed, mark order as FAILED, no points
 *
 * Orchestration Benefits:
 *   - Purchase service controls the entire flow
 *   - Built-in retry mechanism (3 attempts with exponential backoff: 200ms, 400ms, 800ms)
 *   - Compensation via pending_point_awards table + background job
 *   - Synchronous call to Points allows returning totalPoints in response
 *   - Full idempotency support
 *
 * Idempotency:
 *   - verifyPayment checks order.status AND order.pointsAwarded before processing
 *   - Points service uses correlationId = purchase:${orderId}
 *   - Safe to call verifyPayment multiple times (e.g., duplicate PSP callbacks)
 *
 * Compensation Strategy:
 *   - If payment succeeds but Points service is unreachable:
 *     → Order remains PAID (user actually paid)
 *     → pointsAwarded = false
 *     → Record saved to pending_point_awards table
 *     → Background job retries every 30 seconds (up to 10 attempts)
 *     → On success: order.pointsAwarded = true, pending record deleted
 *
 * State Transitions:
 *   PENDING_PAYMENT → PAID (pointsAwarded=false) → PAID (pointsAwarded=true)
 *   PENDING_PAYMENT → FAILED
 *
 * See also:
 *   - apps/points/src/presentation/points.controller.ts (points.addForPurchase)
 *   - apps/purchase/src/application/jobs/pending-points-retry.job.ts (background compensation)
 *   - apps/luck-wheel-campaign/src/mock-payment.controller.ts (mock payment UI)
 * ========================================================
 */
@Controller()
export class PurchaseController {
  // Retry configuration for Points service calls
  private readonly RETRY_ATTEMPTS = 3;
  private readonly RETRY_DELAYS = [200, 400, 800]; // ms - exponential backoff
  private readonly POINTS_TIMEOUT_MS = 5000; // 5 seconds

  constructor(
    private readonly purchaseService: PurchaseDomainService,
    @Inject('NATS_SERVICE') private readonly natsClient: ClientProxy,
  ) {}

  /**
   * SAGA 2 - Step 1: Create Order
   * Creates a new order with PENDING_PAYMENT status and returns checkout URL
   */
  @MessagePattern({ cmd: 'purchase.createOrder' })
  async createOrder(
    @Payload() payload: { userId: string; amount: number },
  ): Promise<CreateOrderResponseDto> {
    if (!payload?.userId || !Number.isFinite(payload.amount)) {
      throw new Error('userId and amount are required');
    }

    if (payload.amount <= 0) {
      throw new Error('Amount must be positive');
    }

    const order = await this.purchaseService.createOrder(
      payload.userId,
      payload.amount,
    );

    const gatewayUrl = process.env.GATEWAY_URL || 'http://localhost:3000';
    const checkoutUrl = `${gatewayUrl}/mock-payments/checkout?token=${order.paymentToken}&orderId=${order.id}`;

    return {
      orderId: order.id,
      amount: order.amount,
      pointsToEarn: order.pointsToEarn,
      checkoutUrl,
    };
  }

  /**
   * SAGA 2 - Steps 2-3-4: Verify Payment, Award Points, and Handle Compensation
   *
   * This is the core orchestration method with full compensation logic:
   *   1. Verify payment token matches order
   *   2. Check for idempotency (already PAID with points awarded)
   *   3. Mark order as PAID
   *   4. Attempt to award points with retry (3 attempts, exponential backoff)
   *   5. If Points service fails permanently:
   *      - Save to pending_point_awards for background retry
   *      - Order remains PAID (user paid successfully)
   *      - pointsAwarded remains false
   *      - Background job will retry later
   *   6. Return order status with totalPoints (if available)
   *
   * SAGA COMPENSATION:
   * If payment is confirmed but Points cannot be updated due to service being down,
   * we store a pending compensation record (pending_point_awards) and retry later.
   * This prevents losing points even if the Points service is temporarily unavailable.
   *
   * The background job (PendingPointsRetryJob) runs every 30 seconds and:
   * - Fetches all PENDING records
   * - Attempts to award points again
   * - On success: marks order.pointsAwarded = true and removes pending record
   * - On failure: increments retry count (max 10 attempts)
   *
   * Idempotency guarantees:
   * - If order.status == PAID AND pointsAwarded == true: return existing result
   * - If order.status == PAID AND pointsAwarded == false: attempt compensation again
   * - correlationId = purchase:${orderId} prevents duplicate points in Points service
   */
  @MessagePattern({ cmd: 'purchase.verifyPayment' })
  async verifyPayment(
    @Payload() payload: { orderId: string; paymentToken: string },
  ): Promise<VerifyPaymentResponseDto> {
    if (!payload?.orderId || !payload?.paymentToken) {
      throw new Error('orderId and paymentToken are required');
    }

    console.log(
      `[PurchaseSaga] Step 2: Verifying payment for order ${payload.orderId}`,
    );

    // Verify the payment token
    const order = await this.purchaseService.verifyPaymentToken(
      payload.orderId,
      payload.paymentToken,
    );

    if (!order) {
      throw new Error('Invalid order or payment token');
    }

    // IDEMPOTENCY CHECK: If already PAID and points awarded, return cached result
    if (order.status === OrderStatus.PAID && order.pointsAwarded) {
      console.log(
        `[PurchaseSaga] Order ${order.id} already completed (PAID + points awarded)`,
      );
      return {
        orderId: order.id,
        status: OrderStatus.PAID,
        amount: order.amount,
        pointsFromThisPurchase: order.pointsToEarn,
        // Note: We can't retrieve totalPoints from cache, would need to query Points service
      };
    }

    // IDEMPOTENCY CHECK: If already PAID but points NOT awarded, attempt compensation
    if (order.status === OrderStatus.PAID && !order.pointsAwarded) {
      console.log(
        `[PurchaseSaga] Order ${order.id} is PAID but points not awarded yet - attempting compensation`,
      );
      const totalPoints = await this.attemptPointsAwardWithRetry(order);
      return {
        orderId: order.id,
        status: OrderStatus.PAID,
        amount: order.amount,
        pointsFromThisPurchase: order.pointsToEarn,
        totalPoints,
      };
    }

    // IDEMPOTENCY CHECK: If already FAILED, return failure state
    if (order.status === OrderStatus.FAILED) {
      console.log(`[PurchaseSaga] Order ${order.id} is already marked as FAILED`);
      return {
        orderId: order.id,
        status: OrderStatus.FAILED,
        amount: order.amount,
        pointsFromThisPurchase: 0,
      };
    }

    // Update order status to PAID (payment was successful)
    console.log(`[PurchaseSaga] Step 3: Marking order ${order.id} as PAID`);
    await this.purchaseService.updateOrderStatus(order.id, OrderStatus.PAID);

    // Attempt to award points if applicable
    let totalPoints: number | undefined;
    if (order.pointsToEarn > 0) {
      totalPoints = await this.attemptPointsAwardWithRetry(order);
    }

    return {
      orderId: order.id,
      status: OrderStatus.PAID,
      amount: order.amount,
      pointsFromThisPurchase: order.pointsToEarn,
      totalPoints,
    };
  }

  /**
   * SAGA 2 - Step 4 (Failure Path): Handle Payment Failure
   *
   * Marks order as FAILED when payment is unsuccessful.
   * No points are awarded in this path.
   *
   * Demonstrates saga failure handling - the orchestrator decides
   * not to proceed with subsequent steps (points award) when payment fails.
   */
  @MessagePattern({ cmd: 'purchase.failPayment' })
  async failPayment(
    @Payload() payload: { orderId: string; paymentToken: string },
  ): Promise<VerifyPaymentResponseDto> {
    if (!payload?.orderId || !payload?.paymentToken) {
      throw new Error('orderId and paymentToken are required');
    }

    const order = await this.purchaseService.verifyPaymentToken(
      payload.orderId,
      payload.paymentToken,
    );

    if (!order) {
      throw new Error('Invalid order or payment token');
    }

    // Handle idempotency
    if (order.status === OrderStatus.FAILED) {
      console.log(`[PurchaseSaga] Order ${order.id} is already marked as FAILED`);
      return {
        orderId: order.id,
        status: OrderStatus.FAILED,
        amount: order.amount,
        pointsFromThisPurchase: 0,
      };
    }

    // Update order status to FAILED
    console.log(`[PurchaseSaga] Marking order ${order.id} as FAILED`);
    await this.purchaseService.updateOrderStatus(order.id, OrderStatus.FAILED);

    return {
      orderId: order.id,
      status: OrderStatus.FAILED,
      amount: order.amount,
      pointsFromThisPurchase: 0,
    };
  }

  /**
   * Helper: Attempt to award points with retry and compensation
   *
   * Strategy:
   * 1. Try to call Points service with 3 retries (exponential backoff: 200ms, 400ms, 800ms)
   * 2. If successful: mark order.pointsAwarded = true, return totalPoints
   * 3. If all retries fail: save to pending_point_awards table for background job
   * 4. Background job will retry up to 10 times every 30 seconds
   *
   * Returns: totalPoints if successful, undefined if failed (compensation queued)
   */
  private async attemptPointsAwardWithRetry(
    order: any,
  ): Promise<number | undefined> {
    console.log(
      `[PurchaseSaga] Step 3: Attempting to award ${order.pointsToEarn} points for order ${order.id}`,
    );

    for (let attempt = 1; attempt <= this.RETRY_ATTEMPTS; attempt++) {
      try {
        console.log(
          `[PurchaseSaga] Points award attempt ${attempt}/${this.RETRY_ATTEMPTS}`,
        );

        const pointsResponse = await firstValueFrom(
          this.natsClient
            .send(
              { cmd: 'points.addForPurchase' },
              {
                userId: order.userId,
                amount: order.pointsToEarn,
                reason: 'PURCHASE',
                metadata: {
                  orderId: order.id,
                  purchaseAmount: order.amount,
                  correlationId: `purchase:${order.id}`,
                },
              },
            )
            .pipe(timeout(this.POINTS_TIMEOUT_MS)),
        );

        // SUCCESS! Mark points as awarded
        console.log(
          `[PurchaseSaga] ✅ Points awarded successfully on attempt ${attempt}`,
        );
        await this.purchaseService.markPointsAwarded(order.id);

        return pointsResponse.totalPoints;
      } catch (error) {
        const errorMsg =
          error instanceof Error ? error.message : 'Unknown error';
        console.error(
          `[PurchaseSaga] ❌ Points award failed (attempt ${attempt}/${this.RETRY_ATTEMPTS}): ${errorMsg}`,
        );

        // If not the last attempt, wait before retrying (exponential backoff)
        if (attempt < this.RETRY_ATTEMPTS) {
          const delayMs = this.RETRY_DELAYS[attempt - 1];
          console.log(`[PurchaseSaga] Waiting ${delayMs}ms before retry...`);
          await this.sleep(delayMs);
        }
      }
    }

    // All retries failed - queue for compensation
    console.warn(
      `[PurchaseSaga] ⚠️ All ${this.RETRY_ATTEMPTS} attempts failed. Queueing for background compensation.`,
    );

    // SAGA COMPENSATION: Save to pending_point_awards table
    try {
      await this.purchaseService.createPendingPointAward({
        userId: order.userId,
        orderId: order.id,
        pointsAmount: order.pointsToEarn,
        purchaseAmount: order.amount,
        lastError: 'Points service unavailable after 3 retries',
      });

      console.log(
        `[PurchaseSaga] 💾 Compensation record created for order ${order.id}. Background job will retry.`,
      );
    } catch (compensationError) {
      console.error(
        `[PurchaseSaga] 🚨 CRITICAL: Failed to create compensation record:`,
        compensationError,
      );
      // This is critical - we should alert/monitor this
    }

    return undefined; // Points not awarded yet, but compensation queued
  }

  /**
   * Helper: Sleep for specified milliseconds
   */
  private sleep(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }

  @MessagePattern({ cmd: 'purchase.getOrder' })
  async getOrder(
    @Payload() payload: { orderId: string },
  ): Promise<VerifyPaymentResponseDto | null> {
    if (!payload?.orderId) {
      throw new Error('orderId is required');
    }

    const order = await this.purchaseService.getOrderById(payload.orderId);

    if (!order) {
      return null;
    }

    return {
      orderId: order.id,
      status: order.status,
      amount: order.amount,
      pointsFromThisPurchase: order.pointsToEarn,
    };
  }

  @MessagePattern({ cmd: 'purchase.getHistory' })
  async getHistory(@Payload() payload: { userId: string }) {
    if (!payload?.userId) {
      throw new Error('userId is required');
    }

    const orders = await this.purchaseService.getOrdersByUserId(payload.userId);

    return {
      userId: payload.userId,
      orders: orders.map((order) => ({
        orderId: order.id,
        amount: order.amount,
        pointsToEarn: order.pointsToEarn,
        status: order.status,
        createdAt: order.createdAt,
      })),
    };
  }
}
