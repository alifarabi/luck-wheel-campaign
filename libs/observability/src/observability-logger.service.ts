import { Injectable, Logger } from '@nestjs/common';
import { CorrelationIdService } from './correlation-id.service';

@Injectable()
export class ObservabilityLoggerService {
  private readonly logger = new Logger('Observability');

  constructor(private readonly correlation: CorrelationIdService) {}

  private formatMessage(message: string, metadata?: Record<string, unknown>) {
    const correlationId = this.correlation.getOrCreateId();
    const meta = metadata ? ` ${JSON.stringify(metadata)}` : '';
    return `[${correlationId}] ${message}${meta}`;
  }

  log(message: string, metadata?: Record<string, unknown>, context?: string) {
    this.logger.log(this.formatMessage(message, metadata), context);
  }

  error(message: string, trace?: string, metadata?: Record<string, unknown>, context?: string) {
    this.logger.error(this.formatMessage(message, metadata), trace, context);
  }

  warn(message: string, metadata?: Record<string, unknown>, context?: string) {
    this.logger.warn(this.formatMessage(message, metadata), context);
  }

  debug(message: string, metadata?: Record<string, unknown>, context?: string) {
    this.logger.debug(this.formatMessage(message, metadata), context);
  }
}
