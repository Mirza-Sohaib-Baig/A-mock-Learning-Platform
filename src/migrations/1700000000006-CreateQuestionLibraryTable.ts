import { MigrationInterface, QueryRunner } from "typeorm";

export class CreateQuestionLibraryTable1754301749660 implements MigrationInterface {
    name = 'CreateQuestionLibraryTable1754301749660'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Create question_library table
        await queryRunner.query(`
            CREATE TABLE IF NOT EXISTS "question_library" (
                "questionId" uuid NOT NULL DEFAULT uuid_generate_v4(),
                "questionText" text NOT NULL,
                "questionType" character varying NOT NULL,
                "difficultyLevel" character varying NOT NULL DEFAULT 'medium',
                "category" character varying NOT NULL DEFAULT 'general',
                "points" integer NOT NULL DEFAULT 1,
                "options" jsonb,
                "correctAnswer" jsonb,
                "explanation" text,
                "isActive" boolean NOT NULL DEFAULT true,
                "createdBy" uuid,
                "createdAt" timestamp without time zone NOT NULL DEFAULT now(),
                "updatedAt" timestamp without time zone NOT NULL DEFAULT now(),
                "isRequired" boolean NOT NULL DEFAULT false,
                CONSTRAINT "PK_question_library_id" PRIMARY KEY ("questionId")
            )
        `);

        // Create indexes for better performance
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_question_library_type" ON "question_library" ("questionType")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_question_library_difficulty" ON "question_library" ("difficultyLevel")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_question_library_category" ON "question_library" ("category")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_question_library_active" ON "question_library" ("isActive")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_question_library_created_by" ON "question_library" ("createdBy")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_question_library_required" ON "question_library" ("isRequired")`);
        await queryRunner.query(`CREATE INDEX IF NOT EXISTS "IDX_question_library_created" ON "question_library" ("createdAt")`);

        // Add foreign key constraint
        await queryRunner.query(`
            ALTER TABLE "question_library" 
            ADD CONSTRAINT "FK_question_library_created_by" 
            FOREIGN KEY ("createdBy") REFERENCES "lms_user"("user_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop foreign key constraint
        await queryRunner.query(`ALTER TABLE "question_library" DROP CONSTRAINT IF EXISTS "FK_question_library_created_by"`);

        // Drop indexes
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_question_library_created"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_question_library_required"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_question_library_created_by"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_question_library_active"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_question_library_category"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_question_library_difficulty"`);
        await queryRunner.query(`DROP INDEX IF EXISTS "IDX_question_library_type"`);

        // Drop table
        await queryRunner.query(`DROP TABLE IF EXISTS "question_library"`);
    }
}
