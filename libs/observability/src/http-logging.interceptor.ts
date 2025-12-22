import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { CorrelationIdService } from './correlation-id.service';
import { randomUUID } from 'crypto';

@Injectable()
export class HttpLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  constructor(private readonly correlation: CorrelationIdService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    if (context.getType() !== 'http') {
      return next.handle();
    }

    const request = context.switchToHttp().getRequest();
    const response = context.switchToHttp().getResponse();

    const correlationId =
      request.correlationId ||
      request.headers['x-correlation-id'] ||
      this.correlation.getId() ||
      randomUUID();

    request.correlationId = correlationId;
    response.setHeader('x-correlation-id', correlationId);

    const start = Date.now();

    return this.correlation.runWithId(correlationId, () =>
      next.handle().pipe(
        tap({
          next: () =>
            this.logger.log(
              this.formatMessage(
                correlationId,
                request.method,
                request.url,
                response.statusCode,
                Date.now() - start,
              ),
            ),
          error: (err) =>
            this.logger.error(
              this.formatMessage(
                correlationId,
                request.method,
                request.url,
                response.statusCode ?? 500,
                Date.now() - start,
              ),
              err?.stack,
            ),
        }),
      ),
    );
  }

  private formatMessage(
    correlationId: string,
    method: string,
    url: string,
    status: number,
    ms: number,
  ) {
    return `[${correlationId}] ${method} ${url} ${status} +${ms}ms`;
  }
}
