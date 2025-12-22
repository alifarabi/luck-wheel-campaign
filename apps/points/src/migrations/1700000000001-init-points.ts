import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitPoints1700000000001 implements MigrationInterface {
  name = 'InitPoints1700000000001';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create point_transactions table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "point_transactions" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "userId" uuid NOT NULL,
        "amount" integer NOT NULL,
        "reason" varchar NOT NULL,
        "metadata" jsonb,
        "correlationId" varchar(200),
        "createdAt" TIMESTAMP NOT NULL DEFAULT now()
      );
    `);

    // Index on userId for querying user transactions
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_point_transactions_userId" ON "point_transactions" ("userId");
    `);

    // Index on createdAt for ordering
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_point_transactions_createdAt" ON "point_transactions" ("createdAt");
    `);

    // Unique index on correlationId for idempotency
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "IDX_point_transactions_correlationId" ON "point_transactions" ("correlationId") WHERE "correlationId" IS NOT NULL;
    `);

    // Create user_points table (balance)
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "user_points" (
        "userId" uuid PRIMARY KEY,
        "balance" integer NOT NULL DEFAULT 0,
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
      );
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS "user_points";');
    await queryRunner.query('DROP TABLE IF EXISTS "point_transactions";');
  }
}
