import { Controller } from '@nestjs/common';
import { EventPattern, Payload } from '@nestjs/microservices';
import { NATS_EVENTS } from '@app/contracts';
import type { UserRegisteredEvent } from '@app/contracts';
import { UserRegisteredEventHandler } from '../application/events/user-registered.handler';

@Controller()
export class UserEventsController {
  constructor(private readonly handler: UserRegisteredEventHandler) {}

  @EventPattern(NATS_EVENTS.USER_REGISTERED)
  async onUserRegistered(@Payload() payload: UserRegisteredEvent) {
    await this.handler.handle(payload);
  }
}
