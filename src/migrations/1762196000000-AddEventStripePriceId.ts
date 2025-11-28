import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddEventStripePriceId1762196000000 implements MigrationInterface {
  name = 'AddEventStripePriceId1762196000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "events" ADD COLUMN "stripe_price_id" character varying(120)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "events" DROP COLUMN "stripe_price_id"`,
    );
  }
}
