import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateQuestionLibraryTable1755092000001 implements MigrationInterface {
    name = 'CreateQuestionLibraryTable1755092000001'

    public async up(queryRunner: QueryRunner): Promise<void> {
        console.log('🚀 Creating question_library table...');
        
        // Create question_library table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "question_library" (
                "questionId" uuid NOT NULL DEFAULT gen_random_uuid(),
                "questionText" text NOT NULL,
                "questionType" character varying NOT NULL,
                "difficultyLevel" character varying NOT NULL DEFAULT 'medium',
                "category" character varying NOT NULL DEFAULT 'general',
                "points" integer NOT NULL DEFAULT 1,
                "options" jsonb,
                "correctAnswer" jsonb,
                "explanation" text,
                "isRequired" boolean NOT NULL DEFAULT false,
                "isActive" boolean NOT NULL DEFAULT true,
                "createdBy" uuid,
                "createdAt" timestamp without time zone NOT NULL DEFAULT now(),
                "updatedAt" timestamp without time zone NOT NULL DEFAULT now(),
                CONSTRAINT "PK_question_library_id" PRIMARY KEY ("questionId")
            )
        `);
        console.log('✅ question_library table created');

        // Create indexes for better performance
        console.log('🔍 Creating indexes...');
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_question_library_type" ON "question_library" ("questionType")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_question_library_difficulty" ON "question_library" ("difficultyLevel")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_question_library_category" ON "question_library" ("category")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_question_library_active" ON "question_library" ("isActive")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_question_library_created_by" ON "question_library" ("createdBy")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_question_library_created_at" ON "question_library" ("createdAt")`);
        console.log('✅ Indexes created');

        // Check if exam_questions table exists and add foreign key constraint
        const examQuestionsTableExists = await queryRunner.hasTable('exam_questions');
        if (examQuestionsTableExists) {
            console.log('🧹 Cleaning up orphaned question references in exam_questions...');
            
            // First, let's see what orphaned references exist
            const orphanedQuestions = await queryRunner.query(`
                SELECT eq."questionId", eq."questionLibraryId"
                FROM "exam_questions" eq
                LEFT JOIN "question_library" ql ON eq."questionLibraryId" = ql."questionId"
                WHERE ql."questionId" IS NULL
            `);
            
            if (orphanedQuestions.length > 0) {
                console.log(`🗑️ Found ${orphanedQuestions.length} orphaned question references, removing...`);
                await queryRunner.query(`
                    DELETE FROM "exam_questions"
                    WHERE "questionLibraryId" NOT IN (SELECT "questionId" FROM "question_library")
                `);
                console.log('✅ Orphaned question references cleaned up');
            } else {
                console.log('ℹ️ No orphaned question references found');
            }
            
            // Check if the constraint already exists before adding it
            const constraintExists = await queryRunner.query(`
                SELECT 1 FROM information_schema.table_constraints 
                WHERE constraint_name = 'FK_exam_questions_question_library' 
                AND table_name = 'exam_questions'
            `);
            
            if (constraintExists.length === 0) {
                console.log('🔗 Adding foreign key constraint to exam_questions table...');
                await queryRunner.query(`
                    ALTER TABLE "exam_questions" 
                    ADD CONSTRAINT "FK_exam_questions_question_library" 
                    FOREIGN KEY ("questionLibraryId") REFERENCES "question_library"("questionId") ON DELETE SET NULL ON UPDATE CASCADE
                `);
                console.log('✅ Foreign key constraint added');
            } else {
                console.log('ℹ️ Foreign key constraint already exists, skipping...');
            }
        } else {
            console.log('ℹ️ exam_questions table does not exist, skipping foreign key constraint');
        }

        console.log('🎉 question_library table migration completed successfully!');
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        console.log('🔄 Rolling back question_library table migration...');
        
        // Drop foreign key constraint if it exists
        const examQuestionsTableExists = await queryRunner.hasTable('exam_questions');
        if (examQuestionsTableExists) {
            // Check if the constraint exists before dropping it
            const constraintExists = await queryRunner.query(`
                SELECT 1 FROM information_schema.table_constraints 
                WHERE constraint_name = 'FK_exam_questions_question_library' 
                AND table_name = 'exam_questions'
            `);
            
            if (constraintExists.length > 0) {
                console.log('🔗 Dropping foreign key constraint...');
                await queryRunner.query(`ALTER TABLE "exam_questions" DROP CONSTRAINT "FK_exam_questions_question_library"`);
                console.log('✅ Foreign key constraint dropped');
            } else {
                console.log('ℹ️ Foreign key constraint does not exist, skipping...');
            }
        }

        // Drop indexes
        console.log('🗑️ Dropping indexes...');
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_question_library_created_at"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_question_library_created_by"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_question_library_active"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_question_library_category"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_question_library_difficulty"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_question_library_type"`);

        // Drop table
        console.log('🗑️ Dropping question_library table...');
        await queryRunner.query(`DROP TABLE IF EXISTS "question_library"`);
        
        console.log('✅ Rollback completed');
    }
}
