import { MigrationInterface, QueryRunner } from "typeorm";

export class AddForeignKeysAndConstraints1754301749662 implements MigrationInterface {
    name = 'AddForeignKeysAndConstraints1754301749662'

    public async up(queryRunner: QueryRunner): Promise<void> {
        // Add foreign key constraints for access_level table
        await queryRunner.query(`
            ALTER TABLE "access_level" 
            ADD CONSTRAINT "FK_access_level_organization_id" 
            FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        // Add foreign key constraints for assignment table
        await queryRunner.query(`
            ALTER TABLE "assignment" 
            ADD CONSTRAINT "FK_assignment_course_id" 
            FOREIGN KEY ("course_id") REFERENCES "course"("course_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

        // Add foreign key constraints for assignment_instance table
        await queryRunner.query(`
            ALTER TABLE "assignment_instance" 
            ADD CONSTRAINT "FK_assignment_instance_assignment_id" 
            FOREIGN KEY ("assignment_id") REFERENCES "assignment"("assignment_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "assignment_instance" 
            ADD CONSTRAINT "FK_assignment_instance_user_id" 
            FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        // Add foreign key constraints for certification table
        await queryRunner.query(`
            ALTER TABLE "certification" 
            ADD CONSTRAINT "FK_certification_course_id" 
            FOREIGN KEY ("course_id") REFERENCES "course"("course_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        // Add foreign key constraints for certification_instance table
        await queryRunner.query(`
            ALTER TABLE "certification_instance" 
            ADD CONSTRAINT "FK_certification_instance_certification_id" 
            FOREIGN KEY ("certification_id") REFERENCES "certification"("certification_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "certification_instance" 
            ADD CONSTRAINT "FK_certification_instance_user_id" 
            FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        // Add foreign key constraints for course table
        await queryRunner.query(`
            ALTER TABLE "course" 
            ADD CONSTRAINT "FK_course_instructor_id" 
            FOREIGN KEY ("instructor_id") REFERENCES "lms_user"("user_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "course" 
            ADD CONSTRAINT "FK_course_organization_id" 
            FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "course" 
            ADD CONSTRAINT "FK_course_access_level_id" 
            FOREIGN KEY ("access_level_id") REFERENCES "access_level"("access_level_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        // Add foreign key constraints for course_comments table
        await queryRunner.query(`
            ALTER TABLE "course_comments" 
            ADD CONSTRAINT "FK_course_comments_course_id" 
            FOREIGN KEY ("course_id") REFERENCES "course"("course_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "course_comments" 
            ADD CONSTRAINT "FK_course_comments_user_id" 
            FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "course_comments" 
            ADD CONSTRAINT "FK_course_comments_approved_by" 
            FOREIGN KEY ("approved_by") REFERENCES "lms_user"("user_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        // Add foreign key constraints for course_progress table
        await queryRunner.query(`
            ALTER TABLE "course_progress" 
            ADD CONSTRAINT "FK_course_progress_user_id" 
            FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "course_progress" 
            ADD CONSTRAINT "FK_course_progress_course_id" 
            FOREIGN KEY ("course_id") REFERENCES "course"("course_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        // Add foreign key constraints for folder table
        await queryRunner.query(`
            ALTER TABLE "folder" 
            ADD CONSTRAINT "FK_folder_created_by" 
            FOREIGN KEY ("created_by") REFERENCES "lms_user"("user_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        // Add foreign key constraints for folder_content table
        await queryRunner.query(`
            ALTER TABLE "folder_content" 
            ADD CONSTRAINT "FK_folder_content_folder_id" 
            FOREIGN KEY ("folder_id") REFERENCES "folder"("folder_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        // Add foreign key constraints for id_mappings table
        await queryRunner.query(`
            ALTER TABLE "id_mappings" 
            ADD CONSTRAINT "FK_id_mappings_internal_id" 
            FOREIGN KEY ("internal_id") REFERENCES "lms_user"("user_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

        // Add foreign key constraints for pending_subscription table
        await queryRunner.query(`
            ALTER TABLE "pending_subscription" 
            ADD CONSTRAINT "FK_pending_subscription_subscription_id" 
            FOREIGN KEY ("subscription_id") REFERENCES "subscription"("subscription_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

        // Add foreign key constraints for quiz_instance table
        await queryRunner.query(`
            ALTER TABLE "quiz_instance" 
            ADD CONSTRAINT "FK_quiz_instance_quiz_id" 
            FOREIGN KEY ("quiz_id") REFERENCES "quiz"("quiz_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "quiz_instance" 
            ADD CONSTRAINT "FK_quiz_instance_user_id" 
            FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        // Add foreign key constraints for resource table (original)
        await queryRunner.query(`
            ALTER TABLE "resource" 
            ADD CONSTRAINT "FK_resource_course_reference_id" 
            FOREIGN KEY ("course_reference_id") REFERENCES "course"("course_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "resource" 
            ADD CONSTRAINT "FK_resource_quiz_id" 
            FOREIGN KEY ("quiz_id") REFERENCES "quiz"("quiz_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "resource" 
            ADD CONSTRAINT "FK_resource_access_level_id" 
            FOREIGN KEY ("access_level_id") REFERENCES "access_level"("access_level_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "resource" 
            ADD CONSTRAINT "FK_resource_organization_id" 
            FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        // Add foreign key constraints for resource_access table
        await queryRunner.query(`
            ALTER TABLE "resource_access" 
            ADD CONSTRAINT "FK_resource_access_resource_id" 
            FOREIGN KEY ("resource_id") REFERENCES "resource"("resource_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "resource_access" 
            ADD CONSTRAINT "FK_resource_access_access_level_id" 
            FOREIGN KEY ("access_level_id") REFERENCES "access_level"("access_level_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

        // Add foreign key constraints for resource_downloads table
        await queryRunner.query(`
            ALTER TABLE "resource_downloads" 
            ADD CONSTRAINT "FK_resource_downloads_resource_id" 
            FOREIGN KEY ("resource_id") REFERENCES "resource"("resource_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

        // Add foreign key constraints for resource_topic table
        await queryRunner.query(`
            ALTER TABLE "resource_topic" 
            ADD CONSTRAINT "FK_resource_topic_resource_id" 
            FOREIGN KEY ("resource_id") REFERENCES "resource"("resource_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "resource_topic" 
            ADD CONSTRAINT "FK_resource_topic_topic_id" 
            FOREIGN KEY ("topic_id") REFERENCES "topic"("topic_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

        // Add foreign key constraints for subscription table
        await queryRunner.query(`
            ALTER TABLE "subscription" 
            ADD CONSTRAINT "FK_subscription_organization_id" 
            FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "subscription" 
            ADD CONSTRAINT "FK_subscription_access_level_id" 
            FOREIGN KEY ("access_level_id") REFERENCES "access_level"("access_level_id") ON DELETE CASCADE ON UPDATE CASCADE
        `);

        // Add foreign key constraints for topic table
        await queryRunner.query(`
            ALTER TABLE "topic" 
            ADD CONSTRAINT "FK_topic_parent_topic_id" 
            FOREIGN KEY ("parent_topic_id") REFERENCES "topic"("topic_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "topic" 
            ADD CONSTRAINT "FK_topic_organization_id" 
            FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        // Add foreign key constraints for user_certification table
        await queryRunner.query(`
            ALTER TABLE "user_certification" 
            ADD CONSTRAINT "FK_user_certification_user_id" 
            FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "user_certification" 
            ADD CONSTRAINT "FK_user_certification_course_id" 
            FOREIGN KEY ("course_id") REFERENCES "course"("course_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "user_certification" 
            ADD CONSTRAINT "FK_user_certification_certification_instance_id" 
            FOREIGN KEY ("certification_instance_id") REFERENCES "certification_instance"("instance_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        // Add foreign key constraints for user_folder table
        await queryRunner.query(`
            ALTER TABLE "user_folder" 
            ADD CONSTRAINT "FK_user_folder_user_id" 
            FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "user_folder" 
            ADD CONSTRAINT "FK_user_folder_folder_id" 
            FOREIGN KEY ("folder_id") REFERENCES "folder"("folder_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        // Add foreign key constraints for user_org table
        await queryRunner.query(`
            ALTER TABLE "user_org" 
            ADD CONSTRAINT "FK_user_org_user_id" 
            FOREIGN KEY ("user_id") REFERENCES "lms_user"("user_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);

        await queryRunner.query(`
            ALTER TABLE "user_org" 
            ADD CONSTRAINT "FK_user_org_organization_id" 
            FOREIGN KEY ("organization_id") REFERENCES "organization"("organization_id") ON DELETE SET NULL ON UPDATE CASCADE
        `);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        // Drop all foreign key constraints in reverse order
        await queryRunner.query(`ALTER TABLE "user_org" DROP CONSTRAINT IF EXISTS "FK_user_org_organization_id"`);
        await queryRunner.query(`ALTER TABLE "user_org" DROP CONSTRAINT IF EXISTS "FK_user_org_user_id"`);
        await queryRunner.query(`ALTER TABLE "user_folder" DROP CONSTRAINT IF EXISTS "FK_user_folder_folder_id"`);
        await queryRunner.query(`ALTER TABLE "user_folder" DROP CONSTRAINT IF EXISTS "FK_user_folder_user_id"`);
        await queryRunner.query(`ALTER TABLE "user_certification" DROP CONSTRAINT IF EXISTS "FK_user_certification_certification_instance_id"`);
        await queryRunner.query(`ALTER TABLE "user_certification" DROP CONSTRAINT IF EXISTS "FK_user_certification_course_id"`);
        await queryRunner.query(`ALTER TABLE "user_certification" DROP CONSTRAINT IF EXISTS "FK_user_certification_user_id"`);
        await queryRunner.query(`ALTER TABLE "topic" DROP CONSTRAINT IF EXISTS "FK_topic_organization_id"`);
        await queryRunner.query(`ALTER TABLE "topic" DROP CONSTRAINT IF EXISTS "FK_topic_parent_topic_id"`);
        await queryRunner.query(`ALTER TABLE "subscription" DROP CONSTRAINT IF EXISTS "FK_subscription_access_level_id"`);
        await queryRunner.query(`ALTER TABLE "subscription" DROP CONSTRAINT IF EXISTS "FK_subscription_organization_id"`);
        await queryRunner.query(`ALTER TABLE "resource_topic" DROP CONSTRAINT IF EXISTS "FK_resource_topic_topic_id"`);
        await queryRunner.query(`ALTER TABLE "resource_topic" DROP CONSTRAINT IF EXISTS "FK_resource_topic_resource_id"`);
        await queryRunner.query(`ALTER TABLE "resource_downloads" DROP CONSTRAINT IF EXISTS "FK_resource_downloads_resource_id"`);
        await queryRunner.query(`ALTER TABLE "resource_access" DROP CONSTRAINT IF EXISTS "FK_resource_access_access_level_id"`);
        await queryRunner.query(`ALTER TABLE "resource_access" DROP CONSTRAINT IF EXISTS "FK_resource_access_resource_id"`);
        await queryRunner.query(`ALTER TABLE "resource" DROP CONSTRAINT IF EXISTS "FK_resource_organization_id"`);
        await queryRunner.query(`ALTER TABLE "resource" DROP CONSTRAINT IF EXISTS "FK_resource_access_level_id"`);
        await queryRunner.query(`ALTER TABLE "resource" DROP CONSTRAINT IF EXISTS "FK_resource_quiz_id"`);
        await queryRunner.query(`ALTER TABLE "resource" DROP CONSTRAINT IF EXISTS "FK_resource_course_reference_id"`);
        await queryRunner.query(`ALTER TABLE "quiz_instance" DROP CONSTRAINT IF EXISTS "FK_quiz_instance_user_id"`);
        await queryRunner.query(`ALTER TABLE "quiz_instance" DROP CONSTRAINT IF EXISTS "FK_quiz_instance_quiz_id"`);
        await queryRunner.query(`ALTER TABLE "pending_subscription" DROP CONSTRAINT IF EXISTS "FK_pending_subscription_subscription_id"`);
        await queryRunner.query(`ALTER TABLE "id_mappings" DROP CONSTRAINT IF EXISTS "FK_id_mappings_internal_id"`);
        await queryRunner.query(`ALTER TABLE "folder_content" DROP CONSTRAINT IF EXISTS "FK_folder_content_folder_id"`);
        await queryRunner.query(`ALTER TABLE "folder" DROP CONSTRAINT IF EXISTS "FK_folder_created_by"`);
        await queryRunner.query(`ALTER TABLE "course_progress" DROP CONSTRAINT IF EXISTS "FK_course_progress_course_id"`);
        await queryRunner.query(`ALTER TABLE "course_progress" DROP CONSTRAINT IF EXISTS "FK_course_progress_user_id"`);
        await queryRunner.query(`ALTER TABLE "course_comments" DROP CONSTRAINT IF EXISTS "FK_course_comments_approved_by"`);
        await queryRunner.query(`ALTER TABLE "course_comments" DROP CONSTRAINT IF EXISTS "FK_course_comments_user_id"`);
        await queryRunner.query(`ALTER TABLE "course_comments" DROP CONSTRAINT IF EXISTS "FK_course_comments_course_id"`);
        await queryRunner.query(`ALTER TABLE "course" DROP CONSTRAINT IF EXISTS "FK_course_access_level_id"`);
        await queryRunner.query(`ALTER TABLE "course" DROP CONSTRAINT IF EXISTS "FK_course_organization_id"`);
        await queryRunner.query(`ALTER TABLE "course" DROP CONSTRAINT IF EXISTS "FK_course_instructor_id"`);
        await queryRunner.query(`ALTER TABLE "certification_instance" DROP CONSTRAINT IF EXISTS "FK_certification_instance_user_id"`);
        await queryRunner.query(`ALTER TABLE "certification_instance" DROP CONSTRAINT IF EXISTS "FK_certification_instance_certification_id"`);
        await queryRunner.query(`ALTER TABLE "certification" DROP CONSTRAINT IF EXISTS "FK_certification_course_id"`);
        await queryRunner.query(`ALTER TABLE "assignment_instance" DROP CONSTRAINT IF EXISTS "FK_assignment_instance_user_id"`);
        await queryRunner.query(`ALTER TABLE "assignment_instance" DROP CONSTRAINT IF EXISTS "FK_assignment_instance_assignment_id"`);
        await queryRunner.query(`ALTER TABLE "assignment" DROP CONSTRAINT IF EXISTS "FK_assignment_course_id"`);
        await queryRunner.query(`ALTER TABLE "access_level" DROP CONSTRAINT IF EXISTS "FK_access_level_organization_id"`);
    }
}
