import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitWheel1700000000002 implements MigrationInterface {
  name = 'InitWheel1700000000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Create wheel_spins table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "wheel_spins" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "userId" uuid NOT NULL,
        "prizeType" varchar NOT NULL,
        "prizePayload" jsonb,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_wheel_spins_userId_createdAt" ON "wheel_spins" ("userId", "createdAt");
    `);

    // Create user_rewards table
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "user_rewards" (
        "id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
        "userId" uuid NOT NULL,
        "prizeType" varchar NOT NULL,
        "count" integer NOT NULL DEFAULT 1,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_user_rewards_userId" ON "user_rewards" ("userId");
    `);

    // Unique constraint for non-lottery prizes (application will enforce which are non-lottery)
    await queryRunner.query(`
      CREATE UNIQUE INDEX IF NOT EXISTS "IDX_user_rewards_userId_prizeType" 
      ON "user_rewards" ("userId", "prizeType")
      WHERE "prizeType" NOT IN ('LOTTERY_1X', 'LOTTERY_3X');
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS "user_rewards";');
    await queryRunner.query('DROP TABLE IF EXISTS "wheel_spins";');
  }
}
