import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { PointTransaction } from '../infrastructure/entities/point-transaction.entity';
import { PointsBalance } from '../infrastructure/entities/points-balance.entity';

export const pointsTypeOrmConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.POINTS_DB_HOST || process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.POINTS_DB_PORT || process.env.DB_PORT || '5432'),
  username: process.env.POINTS_DB_USER || process.env.DB_USER || 'postgres',
  password: process.env.POINTS_DB_PASSWORD || process.env.DB_PASSWORD || 'postgres',
  database: process.env.POINTS_DB_NAME || 'points_db',
  entities: [PointTransaction, PointsBalance],
  synchronize: process.env.NODE_ENV !== 'production',
  logging: process.env.NODE_ENV === 'development',
};
