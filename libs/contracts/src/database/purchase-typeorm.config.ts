import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { Purchase } from '../entities/purchase.entity';

export const purchaseTypeOrmConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.PURCHASE_DB_HOST || process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.PURCHASE_DB_PORT || process.env.DB_PORT || '5432'),
  username: process.env.PURCHASE_DB_USER || process.env.DB_USER || 'postgres',
  password:
    process.env.PURCHASE_DB_PASSWORD || process.env.DB_PASSWORD || 'postgres',
  database: process.env.PURCHASE_DB_NAME || 'purchase_db',
  entities: [Purchase],
  migrations: ['dist/apps/purchase/src/migrations/*.js'],
  synchronize: process.env.NODE_ENV !== 'production',
  logging: process.env.NODE_ENV === 'development',
};
