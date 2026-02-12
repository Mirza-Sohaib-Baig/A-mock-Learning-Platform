import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddActiveOnWebsiteToRQAssessment1770000000006
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add active_on_website column as bit(1) with default value 1
    await queryRunner.query(`
      ALTER TABLE "rq_resilience_assessment" 
      ADD COLUMN IF NOT EXISTS "active_on_website" bit(1) NOT NULL DEFAULT B'1'
    `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove active_on_website column
    await queryRunner.query(`
      ALTER TABLE "rq_resilience_assessment" 
      DROP COLUMN IF EXISTS "active_on_website"
    `);
  }
}




