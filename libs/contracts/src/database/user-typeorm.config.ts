import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { User } from '@app/contracts';

export const userTypeOrmConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.USER_DB_HOST || 'localhost',
  port: parseInt(process.env.USER_DB_PORT || '5432'),
  username: process.env.USER_DB_USER || 'postgres',
  password: process.env.USER_DB_PASSWORD || 'postgres',
  database: process.env.USER_DB_NAME || 'luck_wheel',
  entities: [User],
  synchronize: process.env.NODE_ENV !== 'production',
  logging: process.env.NODE_ENV === 'development',
};
