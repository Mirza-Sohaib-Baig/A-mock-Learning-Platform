import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddBucketUrlToResources1763200000000
  implements MigrationInterface
{
  name = 'AddBucketUrlToResources1763200000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "resources" ADD "bucket_url" character varying(1000)`,
    );
    await queryRunner.query(
      `ALTER TABLE "resources" ADD "file_key" character varying(500)`,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(`ALTER TABLE "resources" DROP COLUMN "file_key"`);
    await queryRunner.query(`ALTER TABLE "resources" DROP COLUMN "bucket_url"`);
  }
}
