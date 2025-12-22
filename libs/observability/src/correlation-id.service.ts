import { Injectable } from '@nestjs/common';
import { AsyncLocalStorage } from 'async_hooks';
import { randomUUID } from 'crypto';

@Injectable()
export class CorrelationIdService {
  private readonly storage = new AsyncLocalStorage<string>();

  runWithId<T>(id: string, fn: () => T): T {
    return this.storage.run(id, fn);
  }

  getId(): string | undefined {
    return this.storage.getStore();
  }

  getOrCreateId(): string {
    return this.getId() ?? randomUUID();
  }
}
