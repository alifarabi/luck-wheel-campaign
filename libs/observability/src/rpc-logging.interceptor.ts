import {
  CallHandler,
  ExecutionContext,
  Injectable,
  Logger,
  NestInterceptor,
} from '@nestjs/common';
import { randomUUID } from 'crypto';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { CorrelationIdService } from './correlation-id.service';

@Injectable()
export class RpcLoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('RPC');

  constructor(private readonly correlation: CorrelationIdService) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<any> {
    if (context.getType() !== 'rpc') {
      return next.handle();
    }

    const rpcContext: any = context.switchToRpc().getContext();
    const headers = rpcContext?.headers ?? {};
    const incoming = headers['x-correlation-id'] || headers['correlation_id'];
    const correlationId =
      typeof incoming === 'string' && incoming.length > 0
        ? incoming
        : this.correlation.getId() || randomUUID();

    headers['x-correlation-id'] = correlationId;

    const handlerName = context.getHandler()?.name || 'rpc-handler';
    const start = Date.now();

    return this.correlation.runWithId(correlationId, () =>
      next.handle().pipe(
        tap({
          next: () =>
            this.logger.log(
              this.formatMessage(
                correlationId,
                handlerName,
                Date.now() - start,
                'success',
              ),
            ),
          error: (err) =>
            this.logger.error(
              this.formatMessage(
                correlationId,
                handlerName,
                Date.now() - start,
                'error',
              ),
              err?.stack,
            ),
        }),
      ),
    );
  }

  private formatMessage(
    correlationId: string,
    handler: string,
    ms: number,
    outcome: 'success' | 'error',
  ) {
    return `[${correlationId}] ${handler} ${outcome} +${ms}ms`;
  }
}
