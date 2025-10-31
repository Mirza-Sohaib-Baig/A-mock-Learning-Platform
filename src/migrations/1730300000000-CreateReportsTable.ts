import { MigrationInterface, QueryRunner, Table, TableIndex, TableForeignKey } from 'typeorm';

export class CreateReportsTable1730300000000 implements MigrationInterface {
    public async up(queryRunner: QueryRunner): Promise<void> {
        await queryRunner.createTable(
            new Table({
                name: 'reports',
                columns: [
                    {
                        name: 'reportId',
                        type: 'uuid',
                        isPrimary: true,
                        generationStrategy: 'uuid',
                        default: 'gen_random_uuid()',
                    },
                    {
                        name: 'title',
                        type: 'varchar',
                        length: '255',
                        isNullable: false,
                    },
                    {
                        name: 'createdBy',
                        type: 'uuid',
                        isNullable: false,
                    },
                    {
                        name: 'generatedAt',
                        type: 'timestamp',
                        default: 'CURRENT_TIMESTAMP',
                        isNullable: false,
                    },
                    {
                        name: 'filterConfig',
                        type: 'jsonb',
                        isNullable: false,
                    },
                    {
                        name: 'reportType',
                        type: 'varchar',
                        length: '50',
                        default: "'table'",
                        isNullable: false,
                    },
                    {
                        name: 'outputFormat',
                        type: 'varchar',
                        length: '50',
                        default: "'csv'",
                        isNullable: false,
                    },
                ],
            }),
            true,
        );

        // Create indexes
        await queryRunner.createIndex(
            'reports',
            new TableIndex({
                name: 'IDX_reports_createdBy',
                columnNames: ['createdBy'],
            }),
        );

        await queryRunner.createIndex(
            'reports',
            new TableIndex({
                name: 'IDX_reports_generatedAt',
                columnNames: ['generatedAt'],
            }),
        );

        // Create foreign key to user
        await queryRunner.createForeignKey(
            'reports',
            new TableForeignKey({
                columnNames: ['createdBy'],
                referencedColumnNames: ['user_id'],
                referencedTableName: 'lms_user',
                onDelete: 'CASCADE',
                name: 'FK_reports_createdBy',
            }),
        );
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop foreign key
        await queryRunner.dropForeignKey('reports', 'FK_reports_createdBy');

        // Drop indexes
        await queryRunner.dropIndex('reports', 'IDX_reports_generatedAt');
        await queryRunner.dropIndex('reports', 'IDX_reports_createdBy');

        // Drop table
        await queryRunner.dropTable('reports');
    }
}

