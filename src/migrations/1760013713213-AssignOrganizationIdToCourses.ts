import { MigrationInterface, QueryRunner } from "typeorm";

export class AssignOrganizationIdToCourses1760013713213 implements MigrationInterface {

    public async up(queryRunner: QueryRunner): Promise<void> {
        console.log('🔄 Starting organization ID assignment to courses...');
        
        // Get courses that don't have organization_id assigned
        const coursesWithoutOrg = await queryRunner.query(`
            SELECT course_id, created_by, title 
            FROM course 
            WHERE organization_id IS NULL
        `);
        
        console.log(`📊 Found ${coursesWithoutOrg.length} courses without organization assignment`);
        
        let updatedCount = 0;
        let skippedCount = 0;
        
        for (const course of coursesWithoutOrg) {
            // Get the user's organization (where they are admin)
            const userOrg = await queryRunner.query(`
                SELECT uo.organization_id, o.name as organization_name
                FROM user_org uo
                JOIN organization o ON o.organization_id = uo.organization_id
                WHERE uo.user_id = $1 AND uo.is_admin = true
                LIMIT 1
            `, [course.created_by]);
            
            if (userOrg.length > 0) {
                // Update the course with the user's organization
                await queryRunner.query(`
                    UPDATE course 
                    SET organization_id = $1 
                    WHERE course_id = $2
                `, [userOrg[0].organization_id, course.course_id]);
                
                console.log(`✅ Updated course "${course.title}" with organization "${userOrg[0].organization_name}"`);
                updatedCount++;
            } else {
                console.log(`⚠️  Skipped course "${course.title}" - creator not in any organization`);
                skippedCount++;
            }
        }
        
        console.log(`🎉 Organization assignment complete!`);
        console.log(`   - Updated: ${updatedCount} courses`);
        console.log(`   - Skipped: ${skippedCount} courses`);
    }

    public async down(queryRunner: QueryRunner): Promise<void> {
        console.log('🔄 Reverting organization ID assignments...');
        
        // Set all organization_id back to NULL
        const result = await queryRunner.query(`
            UPDATE course 
            SET organization_id = NULL
        `);
        
        console.log(`✅ Reverted organization assignments for all courses`);
    }

}
