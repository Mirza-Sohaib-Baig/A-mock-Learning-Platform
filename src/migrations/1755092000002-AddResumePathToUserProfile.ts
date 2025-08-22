import { MigrationInterface, QueryRunner } from "typeorm";

export class AddResumePathToUserProfile1755092000002 implements MigrationInterface {
    name = 'AddResumePathToUserProfile1755092000002'

    public async up(queryRunner: QueryRunner): Promise<void> {
        console.log('🔧 Adding resumePath field to user_profile table...');
        
        // Add resumePath column to user_profile table
        await queryRunner.query(`
            ALTER TABLE "user_profile" 
            ADD COLUMN IF NOT EXISTS "resume_path" varchar(500)
        `);
        
        console.log('✅ resumePath field added successfully');
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        console.log('🔄 Rolling back resumePath field addition...');
        
        // Remove resumePath column from user_profile table
        await queryRunner.query(`
            ALTER TABLE "user_profile" 
            DROP COLUMN IF EXISTS "resume_path"
        `);
        
        console.log('✅ resumePath field removed successfully');
    }
} 