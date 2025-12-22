import { TypeOrmModuleOptions } from '@nestjs/typeorm';
import { Score } from '../entities/score.entity';

export const scoreTypeOrmConfig: TypeOrmModuleOptions = {
  type: 'postgres',
  host: process.env.SCORE_DB_HOST || process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.SCORE_DB_PORT || process.env.DB_PORT || '5432'),
  username: process.env.SCORE_DB_USER || process.env.DB_USER || 'postgres',
  password:
    process.env.SCORE_DB_PASSWORD || process.env.DB_PASSWORD || 'postgres',
  database: process.env.SCORE_DB_NAME || 'score_db',
  entities: [Score],
  synchronize: process.env.NODE_ENV !== 'production',
  logging: process.env.NODE_ENV === 'development',
};
