import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { User, Score, Reward, Spin, Purchase, Referral } from '@app/contracts';

export const typeOrmConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '5432'),
  username: process.env.DB_USER || 'postgres',
  password: process.env.DB_PASSWORD || 'postgres',
  database: process.env.DB_NAME || 'luck_wheel',
  entities: [User, Score, Reward, Spin, Purchase, Referral],
  synchronize: process.env.NODE_ENV !== 'production',
  logging: process.env.NODE_ENV === 'development',
};
