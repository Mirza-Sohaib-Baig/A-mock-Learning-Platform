import { MigrationInterface, QueryRunner, Table, TableIndex, TableForeignKey } from 'typeorm';

export class CreateResourcesTable1752764032224 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'resources',
        columns: [
          {
            name: 'resource_id',
            type: 'uuid',
            isPrimary: true,
            default: 'gen_random_uuid()',
          },
          {
            name: 'title',
            type: 'varchar',
            length: '255',
            isNullable: false,
          },
          {
            name: 'category_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'format',
            type: 'enum',
            enum: [
              'article',
              'video',
              'pdf',
              'document',
              'image',
              'audio',
              'link',
              'other',
            ],
            default: "'other'",
            isNullable: false,
          },
          {
            name: 'course_id',
            type: 'uuid',
            isNullable: true,
          },
          {
            name: 'uploaded_by_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'content',
            type: 'text',
            isNullable: true,
          },
          {
            name: 'is_active',
            type: 'boolean',
            default: true,
            isNullable: false,
          },
          {
            name: 'download_count',
            type: 'int',
            default: 0,
            isNullable: false,
          },
          {
            name: 'view_count',
            type: 'int',
            default: 0,
            isNullable: false,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            isNullable: false,
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'CURRENT_TIMESTAMP',
            isNullable: false,
          },
        ],
      }),
      true,
    );

    // Create indexes
    await queryRunner.createIndex(
      'resources',
      new TableIndex({
        name: 'IDX_RESOURCES_TITLE',
        columnNames: ['title'],
      }),
    );

    await queryRunner.createIndex(
      'resources',
      new TableIndex({
        name: 'IDX_RESOURCES_CATEGORY_ID',
        columnNames: ['category_id'],
      }),
    );

    await queryRunner.createIndex(
      'resources',
      new TableIndex({
        name: 'IDX_RESOURCES_FORMAT',
        columnNames: ['format'],
      }),
    );

    await queryRunner.createIndex(
      'resources',
      new TableIndex({
        name: 'IDX_RESOURCES_COURSE_ID',
        columnNames: ['course_id'],
      }),
    );

    await queryRunner.createIndex(
      'resources',
      new TableIndex({
        name: 'IDX_RESOURCES_UPLOADED_BY_ID',
        columnNames: ['uploaded_by_id'],
      }),
    );

    // Create foreign keys
    await queryRunner.createForeignKey(
      'resources',
      new TableForeignKey({
        name: 'FK_RESOURCES_COURSE',
        columnNames: ['course_id'],
        referencedColumnNames: ['course_id'],
        referencedTableName: 'course',
        onDelete: 'SET NULL',
      }),
    );

    await queryRunner.createForeignKey(
      'resources',
      new TableForeignKey({
        name: 'FK_RESOURCES_UPLOADED_BY',
        columnNames: ['uploaded_by_id'],
        referencedColumnNames: ['user_id'],
        referencedTableName: 'lms_user',
        onDelete: 'CASCADE',
      }),
    );

    // Note: FK_RESOURCES_CATEGORY will be created in the next migration
    // after the categories table is created
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign keys
    await queryRunner.dropForeignKey('resources', 'FK_RESOURCES_COURSE');
    await queryRunner.dropForeignKey('resources', 'FK_RESOURCES_UPLOADED_BY');

    // Drop indexes
    await queryRunner.dropIndex('resources', 'IDX_RESOURCES_TITLE');
    await queryRunner.dropIndex('resources', 'IDX_RESOURCES_CATEGORY_ID');
    await queryRunner.dropIndex('resources', 'IDX_RESOURCES_FORMAT');
    await queryRunner.dropIndex('resources', 'IDX_RESOURCES_COURSE_ID');
    await queryRunner.dropIndex('resources', 'IDX_RESOURCES_UPLOADED_BY_ID');

    // Drop table
    await queryRunner.dropTable('resources');
  }
} 