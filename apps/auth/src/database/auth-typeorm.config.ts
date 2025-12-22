import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { AuthCredential } from '../infrastructure/entities/auth-credential.entity';

export const authTypeOrmConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.AUTH_DB_HOST || process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.AUTH_DB_PORT || process.env.DB_PORT || '5432'),
  username: process.env.AUTH_DB_USER || process.env.DB_USER || 'postgres',
  password:
    process.env.AUTH_DB_PASSWORD || process.env.DB_PASSWORD || 'postgres',
  database: process.env.AUTH_DB_NAME || 'auth_db',
  entities: [AuthCredential],
  synchronize: process.env.NODE_ENV !== 'production',
  logging: process.env.NODE_ENV === 'development',
};
