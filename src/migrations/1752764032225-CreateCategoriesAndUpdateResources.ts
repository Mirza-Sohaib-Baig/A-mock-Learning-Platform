import { MigrationInterface, QueryRunner, Table, TableIndex, TableForeignKey } from 'typeorm';

export class CreateCategoriesAndUpdateResources1752764032225 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // First, create the categories table
    await queryRunner.createTable(
      new Table({
        name: 'categories',
        columns: [
          {
            name: 'category_id',
            type: 'uuid',
            isPrimary: true,
            default: 'gen_random_uuid()',
          },
          {
            name: 'name',
            type: 'varchar',
            length: '100',
            isNullable: false,
          },
          {
            name: 'description',
            type: 'varchar',
            length: '255',
            isNullable: true,
          },
          {
            name: 'type',
            type: 'enum',
            enum: ['resource', 'exam', 'course', 'general'],
            default: "'general'",
            isNullable: false,
          },
          {
            name: 'color',
            type: 'varchar',
            length: '50',
            isNullable: true,
          },
          {
            name: 'icon',
            type: 'varchar',
            length: '100',
            isNullable: true,
          },
          {
            name: 'sort_order',
            type: 'int',
            default: 0,
            isNullable: false,
          },
          {
            name: 'is_active',
            type: 'boolean',
            default: true,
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

    // Create indexes for categories table
    await queryRunner.createIndex(
      'categories',
      new TableIndex({
        name: 'IDX_CATEGORIES_NAME',
        columnNames: ['name'],
      }),
    );

    await queryRunner.createIndex(
      'categories',
      new TableIndex({
        name: 'IDX_CATEGORIES_TYPE',
        columnNames: ['type'],
      }),
    );

    await queryRunner.createIndex(
      'categories',
      new TableIndex({
        name: 'IDX_CATEGORIES_ACTIVE',
        columnNames: ['is_active'],
      }),
    );

    // Insert default categories for resources
    await queryRunner.query(`
      INSERT INTO categories (name, description, type, color, icon, sort_order) VALUES
      ('Technology', 'Technology related resources', 'resource', '#3B82F6', 'computer', 1),
      ('Science', 'Science related resources', 'resource', '#10B981', 'flask', 2),
      ('Mathematics', 'Mathematics related resources', 'resource', '#F59E0B', 'calculator', 3),
      ('Programming', 'Programming related resources', 'resource', '#8B5CF6', 'code', 4),
      ('Literature', 'Literature related resources', 'resource', '#EF4444', 'book', 5),
      ('History', 'History related resources', 'resource', '#6B7280', 'landmark', 6),
      ('Geography', 'Geography related resources', 'resource', '#059669', 'globe', 7),
      ('Physics', 'Physics related resources', 'resource', '#DC2626', 'atom', 8),
      ('Chemistry', 'Chemistry related resources', 'resource', '#7C3AED', 'test-tube', 9),
      ('Biology', 'Biology related resources', 'resource', '#16A34A', 'dna', 10),
      ('Computer Science', 'Computer Science related resources', 'resource', '#2563EB', 'laptop', 11),
      ('Business', 'Business related resources', 'resource', '#9333EA', 'briefcase', 12),
      ('Economics', 'Economics related resources', 'resource', '#EA580C', 'chart-line', 13),
      ('Psychology', 'Psychology related resources', 'resource', '#DB2777', 'brain', 14),
      ('Sociology', 'Sociology related resources', 'resource', '#0891B2', 'users', 15),
      ('Other', 'Other resources', 'resource', '#6B7280', 'ellipsis', 16)
    `);

    // Now update the resources table structure
    // First, drop the old resources table if it exists
    await queryRunner.query(`DROP TABLE IF EXISTS resources CASCADE`);

    // Create the new resources table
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

    // Create indexes for resources table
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

    await queryRunner.createIndex(
      'resources',
      new TableIndex({
        name: 'IDX_RESOURCES_CATEGORY_ID',
        columnNames: ['category_id'],
      }),
    );

    // Create foreign keys for resources table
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

    await queryRunner.createForeignKey(
      'resources',
      new TableForeignKey({
        name: 'FK_RESOURCES_CATEGORY',
        columnNames: ['category_id'],
        referencedColumnNames: ['category_id'],
        referencedTableName: 'categories',
        onDelete: 'RESTRICT',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign keys for resources
    await queryRunner.dropForeignKey('resources', 'FK_RESOURCES_COURSE');
    await queryRunner.dropForeignKey('resources', 'FK_RESOURCES_UPLOADED_BY');
    await queryRunner.dropForeignKey('resources', 'FK_RESOURCES_CATEGORY');

    // Drop indexes for resources
    await queryRunner.dropIndex('resources', 'IDX_RESOURCES_TITLE');
    await queryRunner.dropIndex('resources', 'IDX_RESOURCES_FORMAT');
    await queryRunner.dropIndex('resources', 'IDX_RESOURCES_COURSE_ID');
    await queryRunner.dropIndex('resources', 'IDX_RESOURCES_UPLOADED_BY_ID');
    await queryRunner.dropIndex('resources', 'IDX_RESOURCES_CATEGORY_ID');

    // Drop resources table
    await queryRunner.dropTable('resources');

    // Drop indexes for categories
    await queryRunner.dropIndex('categories', 'IDX_CATEGORIES_NAME');
    await queryRunner.dropIndex('categories', 'IDX_CATEGORIES_TYPE');
    await queryRunner.dropIndex('categories', 'IDX_CATEGORIES_ACTIVE');

    // Drop categories table
    await queryRunner.dropTable('categories');
  }
} 