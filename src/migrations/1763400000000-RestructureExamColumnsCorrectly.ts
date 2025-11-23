import { MigrationInterface, QueryRunner } from 'typeorm';

export class RestructureExamColumnsCorrectly1763400000000 implements MigrationInterface {
    name = 'RestructureExamColumnsCorrectly1763400000000';

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Step 1: Create new exam_subtype_enum for subtypes (Final, Midterm, Quiz, etc.)
        await queryRunner.query(`
      CREATE TYPE exam_subtype_enum AS ENUM (
        'final',
        'midterm',
        'quiz',
        'assignment',
        'practical',
        'project',
        'homework'
      );
    `);

        // Step 2: Create new exam_category_enum with correct values (Practicum, Proctored, etc.)
        await queryRunner.query(`
      CREATE TYPE exam_category_enum_new AS ENUM (
        'practicum',
        'proctored',
        'practice_assignment',
        'pre_assessment',
        'post_assessment'
      );
    `);

        // Step 3: Add new examSubtype column (nullable) as text first to avoid enum issues
        await queryRunner.query(`
      ALTER TABLE exams
      ADD COLUMN "examSubtype_temp" TEXT NULL;
    `);

        // Step 4: Migrate old examCategory values to new examSubtype_temp column
        // Only for exams that have a category that should be a subtype
        await queryRunner.query(`
      UPDATE exams
      SET "examSubtype_temp" = "examCategory"::text
      WHERE "examCategory" IN ('final', 'midterm', 'quiz', 'assignment', 'practical', 'project', 'homework')
      AND "examType" IN ('practicum', 'proctored', 'practice_assignment');
    `);

        // Step 5: For pre/post assessments, ensure subtype is NULL
        await queryRunner.query(`
      UPDATE exams
      SET "examSubtype_temp" = NULL
      WHERE "examCategory" IN ('pre_assessment', 'post_assessment');
    `);

        // Step 6: Convert examSubtype_temp to enum type
        await queryRunner.query(`
      ALTER TABLE exams
      ALTER COLUMN "examSubtype_temp" TYPE exam_subtype_enum
      USING "examSubtype_temp"::exam_subtype_enum;
    `);

        // Step 7: Rename to final column name
        await queryRunner.query(`
      ALTER TABLE exams
      RENAME COLUMN "examSubtype_temp" TO "examSubtype";
    `);

        // Step 8: Add temporary column for new examCategory
        await queryRunner.query(`
      ALTER TABLE exams
      ADD COLUMN "examCategory_new" TEXT;
    `);

        // Step 9: Migrate data: copy examType to examCategory_new
        await queryRunner.query(`
      UPDATE exams
      SET "examCategory_new" = "examType"::text;
    `);

        // Step 10: Handle pre/post assessments that are currently in examCategory
        await queryRunner.query(`
      UPDATE exams
      SET "examCategory_new" = "examCategory"::text
      WHERE "examCategory" IN ('pre_assessment', 'post_assessment');
    `);

        // Step 11: Convert to enum type
        await queryRunner.query(`
      ALTER TABLE exams
      ALTER COLUMN "examCategory_new" TYPE exam_category_enum_new
      USING "examCategory_new"::exam_category_enum_new;
    `);

        // Step 12: Drop old examCategory column
        await queryRunner.query(`
      ALTER TABLE exams
      DROP COLUMN "examCategory";
    `);

        // Step 13: Drop old examType column
        await queryRunner.query(`
      ALTER TABLE exams
      DROP COLUMN "examType";
    `);

        // Step 14: Rename examCategory_new to examCategory
        await queryRunner.query(`
      ALTER TABLE exams
      RENAME COLUMN "examCategory_new" TO "examCategory";
    `);

        // Step 15: Drop old exam_type_enum
        await queryRunner.query(`
      DROP TYPE IF EXISTS exams_examtype_enum;
    `);

        // Step 16: Drop old exam_category_enum
        await queryRunner.query(`
      DROP TYPE IF EXISTS exam_category_enum;
    `);

        // Step 17: Rename new enum to standard name
        await queryRunner.query(`
      ALTER TYPE exam_category_enum_new RENAME TO exam_category_enum;
    `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Revert: This is complex, so we'll provide a basic structure
        // Create old exam_type_enum
        await queryRunner.query(`
      CREATE TYPE exams_examtype_enum AS ENUM (
        'practicum',
        'proctored',
        'practice_assignment',
        'pre_assessment',
        'post_assessment'
      );
    `);

        // Rename examCategory back to examType
        await queryRunner.query(`
      ALTER TABLE exams
      RENAME COLUMN "examCategory" TO "examType";
    `);

        // Change type back
        await queryRunner.query(`
      ALTER TABLE exams
      ALTER COLUMN "examType" TYPE exams_examtype_enum
      USING "examType"::text::exams_examtype_enum;
    `);

        // Add back examCategory column with old values
        await queryRunner.query(`
      CREATE TYPE exam_category_enum_old AS ENUM (
        'final',
        'midterm',
        'quiz',
        'assignment',
        'practical',
        'project',
        'homework',
        'pre_assessment',
        'post_assessment'
      );
    `);

        await queryRunner.query(`
      ALTER TABLE exams
      ADD COLUMN "examCategory" exam_category_enum_old;
    `);

        // Migrate data back
        await queryRunner.query(`
      UPDATE exams
      SET "examCategory" = "examSubtype"::text::exam_category_enum_old
      WHERE "examSubtype" IS NOT NULL;
    `);

        await queryRunner.query(`
      UPDATE exams
      SET "examCategory" = 'pre_assessment'::exam_category_enum_old
      WHERE "examType" = 'pre_assessment';
    `);

        await queryRunner.query(`
      UPDATE exams
      SET "examCategory" = 'post_assessment'::exam_category_enum_old
      WHERE "examType" = 'post_assessment';
    `);

        // Drop examSubtype column
        await queryRunner.query(`
      ALTER TABLE exams
      DROP COLUMN "examSubtype";
    `);

        // Drop new enums
        await queryRunner.query(`
      DROP TYPE IF EXISTS exam_subtype_enum;
    `);

        await queryRunner.query(`
      DROP TYPE IF EXISTS exam_category_enum;
    `);

        await queryRunner.query(`
      ALTER TYPE exam_category_enum_old RENAME TO exam_category_enum;
    `);
    }
}

