import { Injectable, Inject } from '@nestjs/common';
import { ClientProxy } from '@nestjs/microservices';
import { NATS_EVENTS, UserRegisteredEvent } from '@app/contracts';

/**
 * Publisher for user.registered domain event.
 * Publishes to NATS event bus consumed by User/Profile and Points services.
 */
@Injectable()
export class UserRegisteredPublisher {
  constructor(@Inject('NATS') private readonly natsClient: ClientProxy) {}

  async publish(event: UserRegisteredEvent): Promise<void> {
    const payload: UserRegisteredEvent = {
      userId: event.userId,
      phoneNumber: event.phoneNumber,
      referrerCode: event.referrerCode ?? event.referralCode ?? null,
      referralCode: event.referralCode ?? null,
      timestamp: event.timestamp ?? new Date(),
    };

    this.natsClient.emit(NATS_EVENTS.USER_REGISTERED, payload);
  }
}
