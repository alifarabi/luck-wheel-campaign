import { Injectable, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { CorrelationIdService } from './correlation-id.service';

@Injectable()
export class CorrelationIdMiddleware implements NestMiddleware {
  constructor(private readonly correlation: CorrelationIdService) {}

  use(req: any, res: any, next: () => void) {
    const headerValue = req.headers?.['x-correlation-id'];
    const correlationId =
      typeof headerValue === 'string' && headerValue.length > 0
        ? headerValue
        : randomUUID();

    req.correlationId = correlationId;
    res.setHeader('x-correlation-id', correlationId);

    this.correlation.runWithId(correlationId, () => next());
  }
}
