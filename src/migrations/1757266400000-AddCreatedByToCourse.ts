import { MigrationInterface, QueryRunner } from "typeorm";

export class AddCreatedByToCourse1757266400000 implements MigrationInterface {
    name = 'AddCreatedByToCourse1757266400000'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add created_by column to course table
        await queryRunner.query(`ALTER TABLE "course" ADD "created_by" uuid`);
        
        // Add foreign key constraint
        await queryRunner.query(`ALTER TABLE "course" ADD CONSTRAINT "FK_course_created_by" FOREIGN KEY ("created_by") REFERENCES "lms_user"("user_id") ON DELETE NO ACTION ON UPDATE NO ACTION`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Remove foreign key constraint
        await queryRunner.query(`ALTER TABLE "course" DROP CONSTRAINT "FK_course_created_by"`);
        
        // Remove created_by column
        await queryRunner.query(`ALTER TABLE "course" DROP COLUMN "created_by"`);
    }
}
