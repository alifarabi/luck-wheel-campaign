import { Injectable } from '@nestjs/common';
import { CorrelationIdService } from './correlation-id.service';

@Injectable()
export class CorrelationMetadataService {
  constructor(private readonly correlation: CorrelationIdService) {}

  getHeaders(additional?: Record<string, string>): Record<string, string> {
    const correlationId = this.correlation.getOrCreateId();
    return {
      'x-correlation-id': correlationId,
      ...additional,
    };
  }

  decoratePayload<T extends Record<string, unknown>>(payload: T): T & { correlationId: string } {
    const correlationId = this.correlation.getOrCreateId();
    return {
      ...payload,
      correlationId,
    };
  }
}
