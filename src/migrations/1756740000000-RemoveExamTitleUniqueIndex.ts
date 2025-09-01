import { MigrationInterface, QueryRunner } from 'typeorm';

export class RemoveExamTitleUniqueIndex1756740000000
  implements MigrationInterface
{
  name = 'RemoveExamTitleUniqueIndex1756740000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    // Check if the unique index exists before trying to drop it
    const indexExists = await queryRunner.query(`
            SELECT indexname 
            FROM pg_indexes 
            WHERE tablename = 'exams' 
            AND indexname = 'IDX_727279dd01df8930f7ab397022'
        `);

    if (indexExists.length > 0) {
      // Drop the unique index on exam title
      await queryRunner.query(
        `DROP INDEX "public"."IDX_727279dd01df8930f7ab397022"`,
      );
    }
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Recreate the unique index on exam title
    await queryRunner.query(
      `CREATE UNIQUE INDEX "IDX_727279dd01df8930f7ab397022" ON "exams" ("title")`,
    );
  }
}
