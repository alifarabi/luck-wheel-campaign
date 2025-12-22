import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { Spin } from '../entities/spin.entity';

export const spinTypeOrmConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.SPIN_DB_HOST || process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.SPIN_DB_PORT || process.env.DB_PORT || '5432'),
  username: process.env.SPIN_DB_USER || process.env.DB_USER || 'postgres',
  password:
    process.env.SPIN_DB_PASSWORD || process.env.DB_PASSWORD || 'postgres',
  database: process.env.SPIN_DB_NAME || 'spin_db',
  entities: [Spin],
  synchronize: process.env.NODE_ENV !== 'production',
  logging: process.env.NODE_ENV === 'development',
};
