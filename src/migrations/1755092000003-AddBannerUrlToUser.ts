import { MigrationInterface, QueryRunner } from "typeorm";

export class AddBannerUrlToUser1755092000003 implements MigrationInterface {
    name = 'AddBannerUrlToUser1755092000003'

    public async up(queryRunner: QueryRunner): Promise<void> {
        console.log('🔧 Adding bannerUrl field to lms_user table...');
        
        // Add bannerUrl column to lms_user table
        await queryRunner.query(`
            ALTER TABLE "lms_user" 
            ADD COLUMN IF NOT EXISTS "banner_url" text
        `);
        
        console.log('✅ bannerUrl field added successfully');
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        console.log('🔄 Rolling back bannerUrl field addition...');
        
        // Remove bannerUrl column from lms_user table
        await queryRunner.query(`
            ALTER TABLE "lms_user" 
            DROP COLUMN IF EXISTS "banner_url"
        `);
        
        console.log('✅ bannerUrl field removed successfully');
    }
} 