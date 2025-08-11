import { MigrationInterface, QueryRunner, Table, TableIndex } from 'typeorm';

export class CreateAttachmentsTable1752764032227 implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'attachments',
        columns: [
          { name: 'attachment_id', type: 'uuid', isPrimary: true, default: 'gen_random_uuid()' },
          { name: 'original_name', type: 'varchar', length: '255', isNullable: false },
          { name: 'file_name', type: 'varchar', length: '255', isNullable: false },
          { name: 'file_path', type: 'varchar', length: '500', isNullable: false },
          { name: 'mime_type', type: 'varchar', length: '100', isNullable: false },
          { name: 'file_size', type: 'bigint', isNullable: false },
          { name: 'type', type: 'enum', enum: ['image', 'document', 'video', 'audio', 'pdf', 'other'], default: "'other'", isNullable: false },
          { name: 'attachable_type', type: 'varchar', length: '100', isNullable: false },
          { name: 'attachable_id', type: 'uuid', isNullable: false },
          { name: 'field', type: 'varchar', length: '100', isNullable: true },
          { name: 'uploaded_by_id', type: 'uuid', isNullable: false },
          { name: 'download_count', type: 'int', default: 0, isNullable: false },
          { name: 'is_active', type: 'boolean', default: true, isNullable: false },
          { name: 'created_at', type: 'timestamp', default: 'CURRENT_TIMESTAMP', isNullable: false },
          { name: 'updated_at', type: 'timestamp', default: 'CURRENT_TIMESTAMP', isNullable: false },
        ],
      }),
      true,
    );

    // Create indexes
    await queryRunner.createIndex('attachments', new TableIndex({ name: 'IDX_ATTACHMENTS_ATTACHABLE', columnNames: ['attachable_type', 'attachable_id'] }));
    await queryRunner.createIndex('attachments', new TableIndex({ name: 'IDX_ATTACHMENTS_UPLOADED_BY', columnNames: ['uploaded_by_id'] }));
    await queryRunner.createIndex('attachments', new TableIndex({ name: 'IDX_ATTACHMENTS_TYPE', columnNames: ['type'] }));
    await queryRunner.createIndex('attachments', new TableIndex({ name: 'IDX_ATTACHMENTS_ACTIVE', columnNames: ['is_active'] }));
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.dropIndex('attachments', 'IDX_ATTACHMENTS_ATTACHABLE');
    await queryRunner.dropIndex('attachments', 'IDX_ATTACHMENTS_UPLOADED_BY');
    await queryRunner.dropIndex('attachments', 'IDX_ATTACHMENTS_TYPE');
    await queryRunner.dropIndex('attachments', 'IDX_ATTACHMENTS_ACTIVE');
    await queryRunner.dropTable('attachments');
  }
} 