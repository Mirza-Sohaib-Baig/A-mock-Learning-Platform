import { MigrationInterface, QueryRunner } from 'typeorm';

export class MigrateDataToUnifiedTable1757300000002 implements MigrationInterface {
  name = 'MigrateDataToUnifiedTable1757300000002';

  public async up(queryRunner: QueryRunner): Promise<void> {
    console.log('Starting data migration to unified course_progress table...');

    // Step 1: Migrate data from course_progress_summary table
    await queryRunner.query(`
      INSERT INTO course_progress_unified (
        user_id,
        course_id,
        overall_progress_percentage,
        overall_completion_status,
        overall_success_status,
        total_lessons,
        completed_lessons,
        in_progress_lessons,
        not_started_lessons,
        total_time_spent,
        estimated_total_time,
        overall_score,
        passing_score,
        passed,
        scorm_progress_measure,
        calculation_method,
        content_progress,
        current_lesson_slug,
        suspend_data,
        first_accessed,
        last_accessed,
        completed_at,
        metadata,
        created_at,
        updated_at
      )
      SELECT 
        user_id,
        course_id,
        overall_progress_percentage,
        CASE 
          WHEN overall_completion_status = 'not attempted' THEN 'not_started'
          WHEN overall_completion_status = 'incomplete' THEN 'in_progress'
          WHEN overall_completion_status = 'completed' THEN 'completed'
          ELSE 'not_started'
        END as overall_completion_status,
        CASE 
          WHEN overall_success_status = 'passed' THEN 'passed'
          WHEN overall_success_status = 'failed' THEN 'failed'
          ELSE 'unknown'
        END as overall_success_status,
        total_lessons,
        completed_lessons,
        in_progress_lessons,
        not_started_lessons,
        total_time_spent,
        estimated_total_time,
        overall_score,
        passing_score,
        passed,
        scorm_progress_measure,
        calculation_method,
        COALESCE(content_type_progress, '{}'::jsonb) as content_progress,
        current_lesson_slug,
        suspend_data,
        first_accessed,
        last_accessed,
        completed_at,
        COALESCE(metadata, '{}'::jsonb) as metadata,
        created_at,
        updated_at
      FROM course_progress_summary
      WHERE NOT EXISTS (
        SELECT 1 FROM course_progress_unified 
        WHERE course_progress_unified.user_id = course_progress_summary.user_id 
        AND course_progress_unified.course_id = course_progress_summary.course_id
      )
    `);

    console.log('Migrated course_progress_summary data');

    // Step 2: Migrate lesson progress data
    await queryRunner.query(`
      WITH lesson_progress_aggregated AS (
        SELECT 
          lp.user_id,
          lp.course_id,
          jsonb_object_agg(
            lp.lesson_slug,
            jsonb_build_object(
              'completionStatus', 
              CASE 
                WHEN lp.completion_status = 'not_started' THEN 'not_started'
                WHEN lp.completion_status = 'in_progress' THEN 'in_progress'
                WHEN lp.completion_status = 'completed' THEN 'completed'
                WHEN lp.completion_status = 'failed' THEN 'failed'
                ELSE 'not_started'
              END,
              'progressPercentage', lp.progress_percentage,
              'timeSpent', lp.time_spent,
              'firstAccessed', lp.first_accessed,
              'lastAccessed', lp.last_accessed,
              'completedAt', lp.completed_at,
              'score', lp.score,
              'passingScore', lp.passing_score,
              'passed', lp.passed,
              'attemptsCount', lp.attempts_count,
              'bookmark', lp.bookmark,
              'contentProgress', COALESCE(lp.content_progress, '{}'::jsonb),
              'scormData', COALESCE(lp.scorm_data, '{}'::jsonb),
              'metadata', COALESCE(lp.metadata, '{}'::jsonb)
            )
          ) as aggregated_lesson_progress
        FROM lesson_progress lp
        GROUP BY lp.user_id, lp.course_id
      )
      UPDATE course_progress_unified 
      SET lesson_progress = lpa.aggregated_lesson_progress
      FROM lesson_progress_aggregated lpa
      WHERE course_progress_unified.user_id = lpa.user_id 
      AND course_progress_unified.course_id = lpa.course_id
    `);

    console.log('Migrated lesson_progress data');

    // Step 3: Migrate SCORM sessions data
    await queryRunner.query(`
      WITH scorm_sessions_aggregated AS (
        SELECT 
          ss.user_id,
          ss.course_id,
          jsonb_object_agg(
            ss.session_id,
            jsonb_build_object(
              'sessionId', ss.session_id,
              'scoId', ss.sco_id,
              'lessonSlug', ss.lesson_slug,
              'moduleSlug', ss.module_slug,
              'sessionStatus', ss.session_status,
              'completionStatus', ss.completion_status,
              'successStatus', ss.success_status,
              'progressMeasure', ss.progress_measure,
              'scoreScaled', ss.score_scaled,
              'scoreRaw', ss.score_raw,
              'sessionTime', ss.session_time,
              'totalTime', ss.total_time,
              'lessonLocation', ss.lesson_location,
              'suspendData', ss.suspend_data,
              'interactions', COALESCE(ss.interactions, '{}'::jsonb),
              'objectives', COALESCE(ss.objectives, '{}'::jsonb),
              'metadata', COALESCE(ss.metadata, '{}'::jsonb),
              'createdAt', ss.created_at,
              'lastAccessed', ss.last_accessed
            )
          ) as aggregated_sessions
        FROM scorm_sessions ss
        GROUP BY ss.user_id, ss.course_id
      )
      UPDATE course_progress_unified 
      SET scorm_sessions = ssa.aggregated_sessions
      FROM scorm_sessions_aggregated ssa
      WHERE course_progress_unified.user_id = ssa.user_id 
      AND course_progress_unified.course_id = ssa.course_id
    `);

    console.log('Migrated scorm_sessions data');

    // Step 4: Migrate from old course_progress table (if exists)
    await queryRunner.query(`
      INSERT INTO course_progress_unified (
        user_id,
        course_id,
        overall_progress_percentage,
        overall_completion_status,
        total_lessons,
        total_time_spent,
        lesson_progress,
        metadata,
        first_accessed,
        last_accessed,
        created_at,
        updated_at
      )
      SELECT 
        user_id,
        course_id,
        COALESCE((progress_details->>'overallProgressPercentage')::decimal, 0) as overall_progress_percentage,
        CASE 
          WHEN (progress_details->>'completionStatus') = 'completed' THEN 'completed'
          WHEN (progress_details->>'completionStatus') = 'in_progress' THEN 'in_progress'
          ELSE 'not_started'
        END as overall_completion_status,
        COALESCE((progress_details->>'totalLessons')::integer, 0) as total_lessons,
        COALESCE((progress_details->>'totalTimeSpent')::integer, 0) as total_time_spent,
        COALESCE(progress_details->'lessonProgress', '{}'::jsonb) as lesson_progress,
        COALESCE(progress_details, '{}'::jsonb) as metadata,
        last_accessed as first_accessed,
        last_accessed,
        NOW() as created_at,
        NOW() as updated_at
      FROM course_progress
      WHERE NOT EXISTS (
        SELECT 1 FROM course_progress_unified 
        WHERE course_progress_unified.user_id = course_progress.user_id 
        AND course_progress_unified.course_id = course_progress.course_id
      )
      AND user_id IS NOT NULL 
      AND course_id IS NOT NULL
    `);

    console.log('Migrated old course_progress data');

    // Step 5: Set default values for calculated fields
    // Complex calculations will be handled by the application layer
    await queryRunner.query(`
      UPDATE course_progress_unified 
      SET 
        total_lessons = 0,
        completed_lessons = 0,
        in_progress_lessons = 0,
        not_started_lessons = 0,
        total_time_spent = 0,
        scorm_progress_measure = 0
      WHERE total_lessons IS NULL OR total_lessons = 0
    `);

    console.log('Updated overall progress calculations');

    // Step 6: Update completion status based on calculated values
    await queryRunner.query(`
      UPDATE course_progress_unified 
      SET 
        overall_completion_status = (
          CASE 
            WHEN completed_lessons = total_lessons AND total_lessons > 0 THEN 'completed'
            WHEN in_progress_lessons > 0 OR completed_lessons > 0 THEN 'in_progress'
            ELSE 'not_started'
          END
        ),
        overall_success_status = (
          CASE 
            WHEN completed_lessons = total_lessons AND total_lessons > 0 THEN 'passed'
            WHEN overall_completion_status = 'failed' THEN 'failed'
            ELSE 'unknown'
          END
        ),
        completed_at = (
          CASE 
            WHEN completed_lessons = total_lessons AND total_lessons > 0 AND completed_at IS NULL THEN NOW()
            ELSE completed_at
          END
        )
    `);

    console.log('Updated completion status');

    // Step 7: Create records for users who have SCORM sessions but no progress record
    await queryRunner.query(`
      WITH scorm_sessions_aggregated AS (
        SELECT 
          ss.user_id,
          ss.course_id,
          jsonb_object_agg(
            ss.session_id,
            jsonb_build_object(
              'sessionId', ss.session_id,
              'scoId', ss.sco_id,
              'lessonSlug', ss.lesson_slug,
              'moduleSlug', ss.module_slug,
              'sessionStatus', ss.session_status,
              'completionStatus', ss.completion_status,
              'successStatus', ss.success_status,
              'progressMeasure', ss.progress_measure,
              'scoreScaled', ss.score_scaled,
              'scoreRaw', ss.score_raw,
              'sessionTime', ss.session_time,
              'totalTime', ss.total_time,
              'lessonLocation', ss.lesson_location,
              'suspendData', ss.suspend_data,
              'interactions', COALESCE(ss.interactions, '{}'::jsonb),
              'objectives', COALESCE(ss.objectives, '{}'::jsonb),
              'metadata', COALESCE(ss.metadata, '{}'::jsonb),
              'createdAt', ss.created_at,
              'lastAccessed', ss.last_accessed
            )
          ) as aggregated_sessions
        FROM scorm_sessions ss
        WHERE NOT EXISTS (
          SELECT 1 FROM course_progress_unified 
          WHERE course_progress_unified.user_id = ss.user_id 
          AND course_progress_unified.course_id = ss.course_id
        )
        GROUP BY ss.user_id, ss.course_id
      )
      INSERT INTO course_progress_unified (
        user_id,
        course_id,
        overall_progress_percentage,
        overall_completion_status,
        total_lessons,
        scorm_sessions,
        created_at,
        updated_at
      )
      SELECT 
        ssa.user_id,
        ssa.course_id,
        0 as overall_progress_percentage,
        'not_started' as overall_completion_status,
        0 as total_lessons,
        ssa.aggregated_sessions as scorm_sessions,
        NOW() as created_at,
        NOW() as updated_at
      FROM scorm_sessions_aggregated ssa
    `);

    console.log('Created records for users with SCORM sessions only');

    console.log('Data migration to unified table completed successfully!');
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    console.log('Rolling back data migration...');
    
    // Clear the unified table
    await queryRunner.query(`DELETE FROM course_progress_unified`);
    
    console.log('Rollback completed - unified table cleared');
  }
}
