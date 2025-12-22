import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { WheelSpin } from '../infrastructure/entities/wheel-spin.entity';
import { UserReward } from '../infrastructure/entities/user-reward.entity';

export const wheelTypeOrmConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.WHEEL_DB_HOST || process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.WHEEL_DB_PORT || process.env.DB_PORT || '5432'),
  username: process.env.WHEEL_DB_USER || process.env.DB_USER || 'postgres',
  password:
    process.env.WHEEL_DB_PASSWORD || process.env.DB_PASSWORD || 'postgres',
  database: process.env.WHEEL_DB_NAME || 'wheel_db',
  entities: [WheelSpin, UserReward],
  synchronize: process.env.NODE_ENV !== 'production',
  logging: process.env.NODE_ENV === 'development',
};
