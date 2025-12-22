import { createClient } from 'redis';
import type { RedisClientType } from 'redis';

export const redisConfig = {
  host: process.env.REDIS_HOST || 'localhost',
  port: parseInt(process.env.REDIS_PORT || '6379'),
};

export async function createRedisClient(): Promise<RedisClientType> {
  const client = createClient({
    socket: {
      host: redisConfig.host,
      port: redisConfig.port,
    },
  }) as RedisClientType;
  await client.connect();
  return client;
}
