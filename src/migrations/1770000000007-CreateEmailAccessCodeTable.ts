import { MigrationInterface, QueryRunner, Table, TableIndex, TableForeignKey } from 'typeorm';

export class CreateEmailAccessCodeTable1770000000007
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'email_access_code',
        columns: [
          {
            name: 'id',
            type: 'uuid',
            isPrimary: true,
            generationStrategy: 'uuid',
            default: 'uuid_generate_v4()',
          },
          {
            name: 'email',
            type: 'varchar',
            length: '255',
          },
          {
            name: 'code',
            type: 'varchar',
            length: '6',
          },
          {
            name: 'assessment_id',
            type: 'uuid',
            isNullable: true,
          },
          {
            name: 'is_used',
            type: 'boolean',
            default: false,
          },
          {
            name: 'expires_at',
            type: 'timestamp',
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
          },
          {
            name: 'used_at',
            type: 'timestamp',
            isNullable: true,
          },
        ],
      }),
      true,
    );

    // Create indexes
    await queryRunner.createIndex(
      'email_access_code',
      new TableIndex({
        name: 'IDX_email_access_code_email',
        columnNames: ['email'],
      }),
    );

    await queryRunner.createIndex(
      'email_access_code',
      new TableIndex({
        name: 'IDX_email_access_code_code',
        columnNames: ['code'],
      }),
    );

    await queryRunner.createIndex(
      'email_access_code',
      new TableIndex({
        name: 'IDX_email_access_code_expires_at',
        columnNames: ['expires_at'],
      }),
    );

    await queryRunner.createIndex(
      'email_access_code',
      new TableIndex({
        name: 'IDX_email_access_code_email_is_used',
        columnNames: ['email', 'is_used'],
      }),
    );

    // Create foreign key constraint to rq_resilience_assessment
    await queryRunner.createForeignKey(
      'email_access_code',
      new TableForeignKey({
        columnNames: ['assessment_id'],
        referencedColumnNames: ['assessment_id'],
        referencedTableName: 'rq_resilience_assessment',
        onDelete: 'SET NULL',
        name: 'FK_email_access_code_assessment',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign key
    const table = await queryRunner.getTable('email_access_code');
    const foreignKey = table?.foreignKeys.find(
      (fk) => fk.name === 'FK_email_access_code_assessment',
    );
    if (foreignKey) {
      await queryRunner.dropForeignKey('email_access_code', foreignKey);
    }

    // Drop indexes
    await queryRunner.dropIndex(
      'email_access_code',
      'IDX_email_access_code_email_is_used',
    );
    await queryRunner.dropIndex(
      'email_access_code',
      'IDX_email_access_code_expires_at',
    );
    await queryRunner.dropIndex(
      'email_access_code',
      'IDX_email_access_code_code',
    );
    await queryRunner.dropIndex(
      'email_access_code',
      'IDX_email_access_code_email',
    );

    // Drop table
    await queryRunner.dropTable('email_access_code');
  }
}




