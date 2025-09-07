import { MigrationInterface, QueryRunner } from "typeorm";

export class FixInstructorIdConstraint1757269000000 implements MigrationInterface {
    name = 'FixInstructorIdConstraint1757269000000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Check if instructor_id column exists
        const hasInstructorId = await queryRunner.hasColumn('exams', 'instructor_id');
        
        if (hasInstructorId) {
            // First, make the column nullable
            await queryRunner.query(`ALTER TABLE "exams" ALTER COLUMN "instructor_id" DROP NOT NULL;`);
            console.log('Made instructor_id column nullable');
            
            // Then drop the foreign key constraint if it exists
            try {
                await queryRunner.query(`ALTER TABLE "exams" DROP CONSTRAINT "FK_exam_instructor_id";`);
                console.log('Dropped FK_exam_instructor_id constraint');
            } catch (error) {
                console.log('FK_exam_instructor_id constraint does not exist or already dropped');
            }
            
            // Finally drop the column
            await queryRunner.query(`ALTER TABLE "exams" DROP COLUMN "instructor_id";`);
            console.log('Dropped instructor_id column');
        } else {
            console.log('instructor_id column does not exist');
        }
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Recreate the column if needed
        await queryRunner.query(`ALTER TABLE "exams" ADD "instructor_id" uuid`);
        await queryRunner.query(`ALTER TABLE "exams" ADD CONSTRAINT "FK_exam_instructor_id" FOREIGN KEY ("instructor_id") REFERENCES "lms_user"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }
}
