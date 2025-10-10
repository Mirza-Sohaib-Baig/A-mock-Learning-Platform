import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddPrePostAssessmentCategories1757400000000 implements MigrationInterface {
    name = 'AddPrePostAssessmentCategories1757400000000';

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add new values to the exam_category enum type
        // Note: PostgreSQL requires checking if the value already exists before adding
        await queryRunner.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_enum 
          WHERE enumlabel = 'pre_assessment' 
          AND enumtypid = (
            SELECT oid FROM pg_type WHERE typname = 'exam_category_enum'
          )
        ) THEN
          ALTER TYPE exam_category_enum ADD VALUE 'pre_assessment';
        END IF;
      END $$;
    `);

        await queryRunner.query(`
      DO $$ 
      BEGIN
        IF NOT EXISTS (
          SELECT 1 FROM pg_enum 
          WHERE enumlabel = 'post_assessment' 
          AND enumtypid = (
            SELECT oid FROM pg_type WHERE typname = 'exam_category_enum'
          )
        ) THEN
          ALTER TYPE exam_category_enum ADD VALUE 'post_assessment';
        END IF;
      END $$;
    `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Note: PostgreSQL does not support removing values from an enum type directly
        // To revert this migration, you would need to:
        // 1. Create a new enum type without these values
        // 2. Update all columns using the old enum to use the new one
        // 3. Drop the old enum type
        // 4. Rename the new enum type to the old name

        // For simplicity, we're leaving this empty as removing enum values is complex
        // and rarely needed in production environments
        console.log('Downgrade migration not implemented for enum value removal');
    }
}

