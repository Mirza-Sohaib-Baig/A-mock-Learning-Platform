import { MigrationInterface, QueryRunner, TableColumn } from 'typeorm';

export class AddScormImportFileTracking1729423680000
  implements MigrationInterface
{
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add columns for real-time file upload tracking
    await queryRunner.addColumn(
      'scorm_imports',
      new TableColumn({
        name: 'total_files',
        type: 'integer',
        isNullable: true,
        comment: 'Total number of files to upload',
      }),
    );

    await queryRunner.addColumn(
      'scorm_imports',
      new TableColumn({
        name: 'current_file_number',
        type: 'integer',
        isNullable: true,
        comment: 'Current file number being uploaded',
      }),
    );

    await queryRunner.addColumn(
      'scorm_imports',
      new TableColumn({
        name: 'current_file_name',
        type: 'varchar',
        length: '500',
        isNullable: true,
        comment: 'Current file name being uploaded',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Remove the columns in reverse order
    await queryRunner.dropColumn('scorm_imports', 'current_file_name');
    await queryRunner.dropColumn('scorm_imports', 'current_file_number');
    await queryRunner.dropColumn('scorm_imports', 'total_files');
  }
}

