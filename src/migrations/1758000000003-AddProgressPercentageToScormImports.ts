import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddProgressPercentageToScormImports1758000000003
  implements MigrationInterface
{
  name = 'AddProgressPercentageToScormImports1758000000003';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "scorm_imports"
            ADD COLUMN IF NOT EXISTS "progress_percentage" integer DEFAULT 0
        `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`
            ALTER TABLE "scorm_imports"
            DROP COLUMN "progress_percentage"
        `);
  }
}



