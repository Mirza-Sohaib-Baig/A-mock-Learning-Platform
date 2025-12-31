import { MigrationInterface, QueryRunner, Table, TableIndex, TableForeignKey, TableUnique } from 'typeorm';

export class CreateCourseCoachAssignmentsTable1769000000000 implements MigrationInterface {
  name = 'CreateCourseCoachAssignmentsTable1769000000000';

  public async up(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.createTable(
      new Table({
        name: 'course_coach_assignments',
        columns: [
          {
            name: 'assignment_id',
            type: 'uuid',
            isPrimary: true,
            default: 'gen_random_uuid()',
          },
          {
            name: 'course_id',
            type: 'uuid',
            isNullable: false,
          },
          {
            name: 'coach_id',
            type: 'uuid',
            isNullable: false,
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
      }),
      true,
    );

    // Create unique constraint to prevent duplicate assignments
    await queryRunner.createUniqueConstraint(
      'course_coach_assignments',
      new TableUnique({
        name: 'UQ_course_coach_assignments',
        columnNames: ['course_id', 'coach_id'],
      }),
    );

    // Create indexes
    await queryRunner.createIndex(
      'course_coach_assignments',
      new TableIndex({
        name: 'IDX_course_coach_assignments_course_id',
        columnNames: ['course_id'],
      }),
    );

    await queryRunner.createIndex(
      'course_coach_assignments',
      new TableIndex({
        name: 'IDX_course_coach_assignments_coach_id',
        columnNames: ['coach_id'],
      }),
    );

    // Add foreign key constraints
    await queryRunner.createForeignKey(
      'course_coach_assignments',
      new TableForeignKey({
        columnNames: ['course_id'],
        referencedColumnNames: ['course_id'],
        referencedTableName: 'course',
        onDelete: 'CASCADE',
        name: 'FK_course_coach_assignments_course_id',
      }),
    );

    await queryRunner.createForeignKey(
      'course_coach_assignments',
      new TableForeignKey({
        columnNames: ['coach_id'],
        referencedColumnNames: ['user_id'],
        referencedTableName: 'lms_user',
        onDelete: 'CASCADE',
        name: 'FK_course_coach_assignments_coach_id',
      }),
    );
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    // Drop foreign keys
    await queryRunner.dropForeignKey(
      'course_coach_assignments',
      'FK_course_coach_assignments_coach_id',
    );
    await queryRunner.dropForeignKey(
      'course_coach_assignments',
      'FK_course_coach_assignments_course_id',
    );

    // Drop indexes
    await queryRunner.dropIndex(
      'course_coach_assignments',
      'IDX_course_coach_assignments_coach_id',
    );
    await queryRunner.dropIndex(
      'course_coach_assignments',
      'IDX_course_coach_assignments_course_id',
    );

    // Drop table
    await queryRunner.dropTable('course_coach_assignments');
  }
}


