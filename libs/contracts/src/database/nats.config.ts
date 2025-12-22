import { NatsOptions, Transport } from '@nestjs/microservices';

export const natsConfig: NatsOptions = {
  transport: Transport.NATS,
  options: {
    servers: [
      process.env.NATS_URL || process.env.NATS_SERVERS || 'nats://localhost:4222',
    ],
  },
};
