import { MigrationInterface, QueryRunner, Table, Index, Unique } from 'typeorm';

export class CreateUserResourceInteractions1754301749654 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'user_resource_interactions',
        columns: [
          {
            name: 'interaction_id',
            type: 'uuid',
            isPrimary: true,
            default: 'gen_random_uuid()',
          },
          {
            name: 'user_id',
            type: 'uuid',
          },
          {
            name: 'resource_id',
            type: 'uuid',
          },
          {
            name: 'interaction_type',
            type: 'enum',
            enum: ['favorite', 'like', 'dislike'],
          },
          {
            name: 'is_active',
            type: 'boolean',
            default: true,
          },
          {
            name: 'created_at',
            type: 'timestamp',
            default: 'now()',
          },
          {
            name: 'updated_at',
            type: 'timestamp',
            default: 'now()',
          },
        ],
        foreignKeys: [
          {
            columnNames: ['user_id'],
            referencedTableName: 'lms_user',
            referencedColumnNames: ['user_id'],
            onDelete: 'CASCADE',
          },
          {
            columnNames: ['resource_id'],
            referencedTableName: 'resources',
            referencedColumnNames: ['resource_id'],
            onDelete: 'CASCADE',
          },
        ],
        indices: [
          {
            name: 'idx_user_resource_interactions_user_id',
            columnNames: ['user_id'],
          },
          {
            name: 'idx_user_resource_interactions_resource_id',
            columnNames: ['resource_id'],
          },
          {
            name: 'idx_user_resource_interactions_type',
            columnNames: ['interaction_type'],
          },
          {
            name: 'idx_user_resource_interactions_unique',
            columnNames: ['user_id', 'resource_id', 'interaction_type'],
            isUnique: true,
          },
        ],
      }),
      true,
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropTable('user_resource_interactions');
  }
} 