import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { Referral } from '../entities/referral.entity';

export const referralTypeOrmConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.REFERRAL_DB_HOST || process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.REFERRAL_DB_PORT || process.env.DB_PORT || '5432'),
  username: process.env.REFERRAL_DB_USER || process.env.DB_USER || 'postgres',
  password:
    process.env.REFERRAL_DB_PASSWORD || process.env.DB_PASSWORD || 'postgres',
  database: process.env.REFERRAL_DB_NAME || 'referral_db',
  entities: [Referral],
  synchronize: process.env.NODE_ENV !== 'production',
  logging: process.env.NODE_ENV === 'development',
};
