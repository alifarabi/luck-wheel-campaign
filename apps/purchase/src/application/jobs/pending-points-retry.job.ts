import { Injectable, Inject } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { ClientProxy } from '@nestjs/microservices';
import { firstValueFrom, timeout } from 'rxjs';
import { PurchaseDomainService } from '../../domain/services/purchase.domain-service';

/**
 * Background Job: Pending Points Retry
 *
 * This job runs every 30 seconds and retries awarding points for orders
 * where payment was successful but the Points service was unavailable.
 *
 * How it works:
 * 1. Fetch all pending_point_awards with status = PENDING and retries < 10
 * 2. For each record, attempt to call Points service
 * 3. If successful:
 *    - Mark order.pointsAwarded = true
 *    - Mark pending record as COMPLETED
 *    - Delete pending record
 * 4. If failed:
 *    - Increment retries count
 *    - If retries >= 10, mark as FAILED (manual intervention needed)
 *
 * This ensures eventual consistency - points will eventually be awarded
 * even if the Points service is temporarily down during payment processing.
 */
@Injectable()
export class PendingPointsRetryJob {
  private readonly BATCH_SIZE = 50;
  private readonly TIMEOUT_MS = 5000;
  private isRunning = false;

  constructor(
    private readonly purchaseService: PurchaseDomainService,
    @Inject('NATS_SERVICE') private readonly natsClient: ClientProxy,
  ) {}

  /**
   * Runs every 30 seconds
   * Configured via @Cron decorator
   */
  @Cron(CronExpression.EVERY_30_SECONDS)
  async handlePendingPointAwards(): Promise<void> {
    // Prevent concurrent runs
    if (this.isRunning) {
      console.log('[PendingPointsJob] Previous job still running, skipping...');
      return;
    }

    this.isRunning = true;

    try {
      console.log('[PendingPointsJob] Starting compensation retry job...');

      const pendingAwards =
        await this.purchaseService.getPendingPointAwardsForRetry(
          this.BATCH_SIZE,
        );

      if (pendingAwards.length === 0) {
        console.log('[PendingPointsJob] No pending awards to process');
        return;
      }

      console.log(
        `[PendingPointsJob] Found ${pendingAwards.length} pending awards to retry`,
      );

      let successCount = 0;
      let failCount = 0;

      for (const award of pendingAwards) {
        try {
          console.log(
            `[PendingPointsJob] Retrying award for order ${award.orderId} (attempt ${award.retriesCount + 1})`,
          );

          // Attempt to award points
          await firstValueFrom(
            this.natsClient
              .send(
                { cmd: 'points.addForPurchase' },
                {
                  userId: award.userId,
                  amount: award.pointsAmount,
                  reason: 'PURCHASE',
                  metadata: {
                    orderId: award.orderId,
                    purchaseAmount: award.purchaseAmount,
                    correlationId: `purchase:${award.orderId}`,
                    retryAttempt: award.retriesCount + 1,
                  },
                },
              )
              .pipe(timeout(this.TIMEOUT_MS)),
          );

          // SUCCESS! Mark as completed and clean up
          await this.purchaseService.markPendingPointAwardCompleted(
            award.id,
            award.orderId,
          );

          successCount++;
          console.log(
            `[PendingPointsJob] ✅ Successfully awarded points for order ${award.orderId}`,
          );
        } catch (error) {
          // FAILED - increment retry count
          const errorMsg =
            error instanceof Error ? error.message : 'Unknown error';
          await this.purchaseService.incrementPendingPointAwardRetry(
            award.id,
            errorMsg,
          );

          failCount++;
          console.error(
            `[PendingPointsJob] ❌ Failed to award points for order ${award.orderId}: ${errorMsg}`,
          );
        }
      }

      console.log(
        `[PendingPointsJob] Completed: ${successCount} successful, ${failCount} failed`,
      );
    } catch (error) {
      console.error('[PendingPointsJob] Job execution error:', error);
    } finally {
      this.isRunning = false;
    }
  }
}
