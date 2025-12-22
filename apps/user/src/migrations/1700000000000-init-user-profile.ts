import { MigrationInterface, QueryRunner } from 'typeorm';

export class InitUserProfile1700000000000 implements MigrationInterface {
  name = 'InitUserProfile1700000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "user_profiles" (
        "id" uuid PRIMARY KEY,
        "phoneNumber" varchar NOT NULL,
        "referralCode" varchar NOT NULL UNIQUE,
        "inviterId" uuid,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now(),
        "updatedAt" TIMESTAMP NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_user_profiles_phone" ON "user_profiles" ("phoneNumber");
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_user_profiles_inviter" ON "user_profiles" ("inviterId");
    `);

    await queryRunner.query(`
      CREATE TABLE IF NOT EXISTS "referrals" (
        "id" uuid PRIMARY KEY DEFAULT uuid_generate_v4(),
        "inviterId" uuid NOT NULL,
        "inviteeId" uuid NOT NULL,
        "createdAt" TIMESTAMP NOT NULL DEFAULT now()
      );
    `);

    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_referrals_inviter" ON "referrals" ("inviterId");
    `);
    await queryRunner.query(`
      CREATE INDEX IF NOT EXISTS "IDX_referrals_invitee" ON "referrals" ("inviteeId");
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query('DROP TABLE IF EXISTS "referrals";');
    await queryRunner.query('DROP TABLE IF EXISTS "user_profiles";');
  }
}
