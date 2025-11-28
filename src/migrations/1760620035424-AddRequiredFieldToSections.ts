import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddRequiredFieldToSections1760620035424
  implements MigrationInterface
{
  name = 'AddRequiredFieldToSections1760620035424';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add is_required column to rq_assessment_section table
    await queryRunner.query(
      `ALTER TABLE "rq_assessment_section" ADD "is_required" boolean NOT NULL DEFAULT false`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove is_required column from rq_assessment_section table
    await queryRunner.query(
      `ALTER TABLE "rq_assessment_section" DROP COLUMN "is_required"`,
    );
  }
}
