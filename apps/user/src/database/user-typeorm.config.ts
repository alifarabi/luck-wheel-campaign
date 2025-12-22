import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { UserProfile } from '../infrastructure/entities/user-profile.entity';
import { Referral } from '../infrastructure/entities/referral.entity';

export const userTypeOrmConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.USER_DB_HOST || process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.USER_DB_PORT || process.env.DB_PORT || '5432'),
  username: process.env.USER_DB_USER || process.env.DB_USER || 'postgres',
  password: process.env.USER_DB_PASSWORD || process.env.DB_PASSWORD || 'postgres',
  database: process.env.USER_DB_NAME || 'user_db',
  entities: [UserProfile, Referral],
  synchronize: process.env.NODE_ENV !== 'production',
  logging: process.env.NODE_ENV === 'development',
};
