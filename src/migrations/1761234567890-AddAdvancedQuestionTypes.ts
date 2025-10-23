import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddAdvancedQuestionTypes1761234567890 implements MigrationInterface {
    name = 'AddAdvancedQuestionTypes1761234567890';

    public async up(queryRunner: QueryRunner): Promise<void> {
        console.log('🚀 Adding advanced question types to database enum...');

        // Add new question types to the existing enum
        const newTypes = ['likert_scale', 'ranking', 'rating', 'single_choice', 'text', 'long_text'];

        for (const type of newTypes) {
            await queryRunner.query(`
                DO $$ 
                BEGIN
                    IF NOT EXISTS (
                        SELECT 1 FROM pg_enum 
                        WHERE enumlabel = '${type}' 
                        AND enumtypid = (
                            SELECT oid FROM pg_type WHERE typname = 'question_library_questiontype_enum'
                        )
                    ) THEN
                        ALTER TYPE question_library_questiontype_enum ADD VALUE '${type}';
                        RAISE NOTICE 'Added ${type} to question_library_questiontype_enum';
                    ELSE
                        RAISE NOTICE '${type} already exists in question_library_questiontype_enum';
                    END IF;
                END $$;
            `);
        }

        console.log('✅ Advanced question types added to database enum');
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Note: PostgreSQL does not support removing values from an enum type directly
        // To revert this migration, you would need to:
        // 1. Create a new enum type without these values
        // 2. Update all columns using the old enum to use the new one
        // 3. Drop the old enum type
        // 4. Rename the new enum type to the old name

        console.log('⚠️  Downgrade migration not implemented for enum value removal');
        console.log('⚠️  This is because PostgreSQL does not support removing enum values');
    }
}
