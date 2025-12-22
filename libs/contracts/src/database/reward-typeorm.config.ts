import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { Reward } from '../entities/reward.entity';

export const rewardTypeOrmConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.REWARD_DB_HOST || process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.REWARD_DB_PORT || process.env.DB_PORT || '5432'),
  username: process.env.REWARD_DB_USER || process.env.DB_USER || 'postgres',
  password:
    process.env.REWARD_DB_PASSWORD || process.env.DB_PASSWORD || 'postgres',
  database: process.env.REWARD_DB_NAME || 'reward_db',
  entities: [Reward],
  synchronize: process.env.NODE_ENV !== 'production',
  logging: process.env.NODE_ENV === 'development',
};
