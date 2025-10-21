-- Complete Database Schema with B2B Organization Tables
-- Generated for Nebula LMS with Multi-Tenant Organization Support
-- Date: 2025-01-08

-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- =============================================
-- ORGANIZATION TABLES (NEW B2B FEATURES)
-- =============================================

-- Table: organization
CREATE TABLE IF NOT EXISTS "organization" (
  "organization_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "name" character varying(255) NOT NULL,
  "address" character varying(255),
  "email" character varying(255),
  "logo_url" text,
  "config" jsonb,
  "status" character varying(50) DEFAULT 'active',
  "description" text,
  "phone_number" character varying(20),
  "website" character varying(100),
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Primary key for organization
ALTER TABLE "organization" ADD CONSTRAINT "organization_pkey" PRIMARY KEY ("organization_id");

-- Unique constraint for organization name
ALTER TABLE "organization" ADD CONSTRAINT "organization_name_key" UNIQUE ("name");

-- Indexes for organization
CREATE INDEX IF NOT EXISTS "organization_name_idx" ON "organization" ("name");
CREATE INDEX IF NOT EXISTS "organization_status_idx" ON "organization" ("status");
CREATE INDEX IF NOT EXISTS "organization_created_at_idx" ON "organization" ("created_at");

-- Table: user_org
CREATE TABLE IF NOT EXISTS "user_org" (
  "user_org_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL,
  "organization_id" uuid NOT NULL,
  "is_admin" boolean DEFAULT false,
  "role" character varying(50),
  "status" character varying(50) DEFAULT 'active',
  "joined_at" timestamp without time zone,
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Primary key for user_org
ALTER TABLE "user_org" ADD CONSTRAINT "user_org_pkey" PRIMARY KEY ("user_org_id");

-- Unique constraint for user-organization combination
ALTER TABLE "user_org" ADD CONSTRAINT "user_org_user_id_organization_id_key" UNIQUE ("user_id", "organization_id");

-- Foreign key constraints for user_org (will be added after all tables are created)

-- Indexes for user_org
CREATE INDEX IF NOT EXISTS "user_org_user_id_idx" ON "user_org" ("user_id");
CREATE INDEX IF NOT EXISTS "user_org_organization_id_idx" ON "user_org" ("organization_id");
CREATE INDEX IF NOT EXISTS "user_org_is_admin_idx" ON "user_org" ("is_admin");
CREATE INDEX IF NOT EXISTS "user_org_status_idx" ON "user_org" ("status");

-- =============================================
-- EXISTING DATABASE STRUCTURE
-- =============================================

-- Table: access_level
CREATE TABLE IF NOT EXISTS "access_level" (
  "access_level_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "name" character varying NOT NULL,
  "description" text,
  "rank" integer NOT NULL,
  "organization_id" uuid,
  "monthly_price" numeric,
  "yearly_price" numeric,
  "monthly_stripe_link" text,
  "yearly_stripe_link" text,
  "test_monthly_stripe_link" text,
  "test_yearly_stripe_link" text,
  "monthly_price_id" text,
  "yearly_price_id" text,
  "test_monthly_price_id" text,
  "test_yearly_price_id" text,
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Table: assignment
CREATE TABLE IF NOT EXISTS "assignment" (
  "assignment_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "title" character varying,
  "description" text,
  "due_date" timestamp without time zone,
  "course_id" uuid NOT NULL,
  "assignment_location" character varying
);

-- Table: career_objective
CREATE TABLE IF NOT EXISTS "career_objective" (
  "objective_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL,
  "objective_text" text NOT NULL,
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Table: category
CREATE TABLE IF NOT EXISTS "category" (
  "category_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "name" character varying NOT NULL,
  "description" text,
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Table: course
CREATE TABLE IF NOT EXISTS "course" (
  "course_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "title" character varying NOT NULL,
  "description" text,
  "instructor_id" uuid,
  "category_id" uuid,
  "created_by" uuid,
  "organization_id" uuid,
  "status" character varying DEFAULT 'draft',
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Table: course_quiz
CREATE TABLE IF NOT EXISTS "course_quiz" (
  "quiz_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "course_id" uuid NOT NULL,
  "title" character varying NOT NULL,
  "description" text,
  "instructions" text,
  "time_limit" integer,
  "max_attempts" integer DEFAULT 1,
  "passing_score" numeric DEFAULT 70,
  "is_active" boolean DEFAULT true,
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Table: course_quiz_attempt
CREATE TABLE IF NOT EXISTS "course_quiz_attempt" (
  "attempt_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "quiz_id" uuid NOT NULL,
  "user_id" uuid NOT NULL,
  "started_at" timestamp without time zone DEFAULT now(),
  "completed_at" timestamp without time zone,
  "score" numeric,
  "total_questions" integer,
  "correct_answers" integer,
  "attempt_number" integer DEFAULT 1,
  "status" character varying DEFAULT 'in_progress'
);

-- Table: course_quiz_question
CREATE TABLE IF NOT EXISTS "course_quiz_question" (
  "question_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "quiz_id" uuid NOT NULL,
  "question_text" text NOT NULL,
  "question_type" character varying NOT NULL,
  "options" jsonb,
  "correct_answer" jsonb,
  "points" numeric DEFAULT 1,
  "order_index" integer DEFAULT 0,
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Table: course_quiz_response
CREATE TABLE IF NOT EXISTS "course_quiz_response" (
  "response_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "attempt_id" uuid NOT NULL,
  "question_id" uuid NOT NULL,
  "user_answer" jsonb,
  "is_correct" boolean,
  "points_earned" numeric DEFAULT 0,
  "answered_at" timestamp without time zone DEFAULT now()
);

-- Table: employment_history
CREATE TABLE IF NOT EXISTS "employment_history" (
  "employment_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL,
  "company_name" character varying NOT NULL,
  "position" character varying NOT NULL,
  "start_date" date,
  "end_date" date,
  "description" text,
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Table: exam
CREATE TABLE IF NOT EXISTS "exam" (
  "exam_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "title" character varying NOT NULL,
  "description" text,
  "instructor_id" uuid,
  "created_by" uuid,
  "organization_id" uuid,
  "duration_minutes" integer,
  "max_attempts" integer DEFAULT 1,
  "passing_score" numeric DEFAULT 70,
  "is_proctored" boolean DEFAULT false,
  "is_practicum" boolean DEFAULT false,
  "status" character varying DEFAULT 'draft',
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Table: exam_attempt
CREATE TABLE IF NOT EXISTS "exam_attempt" (
  "attempt_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "exam_id" uuid NOT NULL,
  "user_id" uuid NOT NULL,
  "started_at" timestamp without time zone DEFAULT now(),
  "completed_at" timestamp without time zone,
  "score" numeric,
  "total_questions" integer,
  "correct_answers" integer,
  "attempt_number" integer DEFAULT 1,
  "status" character varying DEFAULT 'in_progress',
  "proctoring_data" jsonb
);

-- Table: exam_question
CREATE TABLE IF NOT EXISTS "exam_question" (
  "question_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "exam_id" uuid NOT NULL,
  "question_text" text NOT NULL,
  "question_type" character varying NOT NULL,
  "options" jsonb,
  "correct_answer" jsonb,
  "points" numeric DEFAULT 1,
  "order_index" integer DEFAULT 0,
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Table: exam_response
CREATE TABLE IF NOT EXISTS "exam_response" (
  "response_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "attempt_id" uuid NOT NULL,
  "question_id" uuid NOT NULL,
  "user_answer" jsonb,
  "is_correct" boolean,
  "points_earned" numeric DEFAULT 0,
  "answered_at" timestamp without time zone DEFAULT now()
);

-- Table: learning_goal
CREATE TABLE IF NOT EXISTS "learning_goal" (
  "goal_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL,
  "goal_text" text NOT NULL,
  "target_date" date,
  "status" character varying DEFAULT 'active',
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Table: lms_user
CREATE TABLE IF NOT EXISTS "lms_user" (
  "user_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "first_name" character varying(100),
  "last_name" character varying(100),
  "image_url" text,
  "banner_url" text,
  "username" character varying(50) NOT NULL,
  "password" character varying(100),
  "email" character varying(100) NOT NULL,
  "phone_number" character varying(20),
  "department" character varying(100),
  "join_date" timestamp without time zone,
  "status" integer DEFAULT 1,
  "custom_fields" jsonb DEFAULT '{}',
  "config" jsonb DEFAULT '{}',
  "auth0_user_id" character varying(100),
  "last_active" timestamp without time zone,
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Table: permission
CREATE TABLE IF NOT EXISTS "permission" (
  "permission_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "name" character varying NOT NULL,
  "description" text,
  "resource" character varying,
  "action" character varying,
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Table: profile_question_answer
CREATE TABLE IF NOT EXISTS "profile_question_answer" (
  "answer_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL,
  "question_text" text NOT NULL,
  "answer_text" text NOT NULL,
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Table: resource
CREATE TABLE IF NOT EXISTS "resource" (
  "resource_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "title" character varying NOT NULL,
  "description" text,
  "file_path" character varying,
  "file_size" bigint,
  "mime_type" character varying,
  "uploaded_by_id" uuid,
  "organization_id" uuid,
  "access_level_id" uuid,
  "is_public" boolean DEFAULT false,
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Table: role
CREATE TABLE IF NOT EXISTS "role" (
  "role_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "name" character varying NOT NULL,
  "description" text,
  "is_active" boolean DEFAULT true,
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Table: role_permission
CREATE TABLE IF NOT EXISTS "role_permission" (
  "role_permission_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "role_id" uuid NOT NULL,
  "permission_id" uuid NOT NULL,
  "created_at" timestamp without time zone DEFAULT now()
);

-- Table: scorm_progress
CREATE TABLE IF NOT EXISTS "scorm_progress" (
  "progress_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL,
  "course_id" uuid NOT NULL,
  "scorm_data" jsonb,
  "completion_status" character varying,
  "progress_percentage" numeric,
  "total_time" integer,
  "last_accessed" timestamp without time zone,
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Table: subscription
CREATE TABLE IF NOT EXISTS "subscription" (
  "subscription_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "organization_id" uuid NOT NULL,
  "access_level_id" uuid,
  "name" character varying(100) NOT NULL,
  "description" text,
  "rank" integer NOT NULL,
  "price" numeric(10,2),
  "currency" character(3) DEFAULT 'USD',
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Table: topic
CREATE TABLE IF NOT EXISTS "topic" (
  "topic_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "name" character varying(255) NOT NULL,
  "description" text,
  "organization_id" uuid,
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Table: user_certification
CREATE TABLE IF NOT EXISTS "user_certification" (
  "certification_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL,
  "course_id" uuid NOT NULL,
  "certificate_url" text,
  "issued_at" timestamp without time zone DEFAULT now(),
  "expires_at" timestamp without time zone
);

-- Table: user_course_progress
CREATE TABLE IF NOT EXISTS "user_course_progress" (
  "progress_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL,
  "course_id" uuid NOT NULL,
  "progress_percentage" numeric DEFAULT 0,
  "completed_modules" integer DEFAULT 0,
  "total_modules" integer DEFAULT 0,
  "last_accessed" timestamp without time zone,
  "completed_at" timestamp without time zone,
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Table: user_profile
CREATE TABLE IF NOT EXISTS "user_profile" (
  "profile_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL,
  "bio" text,
  "location" character varying(255),
  "website" character varying(255),
  "linkedin_url" character varying(255),
  "github_url" character varying(255),
  "theme_preference" character varying(20) DEFAULT 'light',
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Table: user_role
CREATE TABLE IF NOT EXISTS "user_role" (
  "user_role_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL,
  "role_id" uuid NOT NULL,
  "created_at" timestamp without time zone DEFAULT now()
);

-- =============================================
-- PRIMARY KEYS
-- =============================================

ALTER TABLE "access_level" ADD CONSTRAINT "access_level_pkey" PRIMARY KEY ("access_level_id");
ALTER TABLE "assignment" ADD CONSTRAINT "assignment_pkey" PRIMARY KEY ("assignment_id");
ALTER TABLE "career_objective" ADD CONSTRAINT "career_objective_pkey" PRIMARY KEY ("objective_id");
ALTER TABLE "category" ADD CONSTRAINT "category_pkey" PRIMARY KEY ("category_id");
ALTER TABLE "course" ADD CONSTRAINT "course_pkey" PRIMARY KEY ("course_id");
ALTER TABLE "course_quiz" ADD CONSTRAINT "course_quiz_pkey" PRIMARY KEY ("quiz_id");
ALTER TABLE "course_quiz_attempt" ADD CONSTRAINT "course_quiz_attempt_pkey" PRIMARY KEY ("attempt_id");
ALTER TABLE "course_quiz_question" ADD CONSTRAINT "course_quiz_question_pkey" PRIMARY KEY ("question_id");
ALTER TABLE "course_quiz_response" ADD CONSTRAINT "course_quiz_response_pkey" PRIMARY KEY ("response_id");
ALTER TABLE "employment_history" ADD CONSTRAINT "employment_history_pkey" PRIMARY KEY ("employment_id");
ALTER TABLE "exam" ADD CONSTRAINT "exam_pkey" PRIMARY KEY ("exam_id");
ALTER TABLE "exam_attempt" ADD CONSTRAINT "exam_attempt_pkey" PRIMARY KEY ("attempt_id");
ALTER TABLE "exam_question" ADD CONSTRAINT "exam_question_pkey" PRIMARY KEY ("question_id");
ALTER TABLE "exam_response" ADD CONSTRAINT "exam_response_pkey" PRIMARY KEY ("response_id");
ALTER TABLE "learning_goal" ADD CONSTRAINT "learning_goal_pkey" PRIMARY KEY ("goal_id");
ALTER TABLE "lms_user" ADD CONSTRAINT "lms_user_pkey" PRIMARY KEY ("user_id");
ALTER TABLE "permission" ADD CONSTRAINT "permission_pkey" PRIMARY KEY ("permission_id");
ALTER TABLE "profile_question_answer" ADD CONSTRAINT "profile_question_answer_pkey" PRIMARY KEY ("answer_id");
ALTER TABLE "resource" ADD CONSTRAINT "resource_pkey" PRIMARY KEY ("resource_id");
ALTER TABLE "role" ADD CONSTRAINT "role_pkey" PRIMARY KEY ("role_id");
ALTER TABLE "role_permission" ADD CONSTRAINT "role_permission_pkey" PRIMARY KEY ("role_permission_id");
ALTER TABLE "scorm_progress" ADD CONSTRAINT "scorm_progress_pkey" PRIMARY KEY ("progress_id");
ALTER TABLE "subscription" ADD CONSTRAINT "subscription_pkey" PRIMARY KEY ("subscription_id");
ALTER TABLE "topic" ADD CONSTRAINT "topic_pkey" PRIMARY KEY ("topic_id");
ALTER TABLE "user_certification" ADD CONSTRAINT "user_certification_pkey" PRIMARY KEY ("certification_id");
ALTER TABLE "user_course_progress" ADD CONSTRAINT "user_course_progress_pkey" PRIMARY KEY ("progress_id");
ALTER TABLE "user_profile" ADD CONSTRAINT "user_profile_pkey" PRIMARY KEY ("profile_id");
ALTER TABLE "user_role" ADD CONSTRAINT "user_role_pkey" PRIMARY KEY ("user_role_id");

-- =============================================
-- UNIQUE CONSTRAINTS
-- =============================================

ALTER TABLE "lms_user" ADD CONSTRAINT "lms_user_username_key" UNIQUE ("username");
ALTER TABLE "lms_user" ADD CONSTRAINT "lms_user_email_key" UNIQUE ("email");
ALTER TABLE "role" ADD CONSTRAINT "role_name_key" UNIQUE ("name");
ALTER TABLE "permission" ADD CONSTRAINT "permission_name_key" UNIQUE ("name");
ALTER TABLE "category" ADD CONSTRAINT "category_name_key" UNIQUE ("name");
ALTER TABLE "topic" ADD CONSTRAINT "topic_name_key" UNIQUE ("name");
ALTER TABLE "access_level" ADD CONSTRAINT "access_level_name_organization_id_key" UNIQUE ("name", "organization_id");
ALTER TABLE "access_level" ADD CONSTRAINT "access_level_rank_key" UNIQUE ("rank");
ALTER TABLE "subscription" ADD CONSTRAINT "subscription_organization_id_name_key" UNIQUE ("organization_id", "name");
ALTER TABLE "user_role" ADD CONSTRAINT "user_role_user_id_role_id_key" UNIQUE ("user_id", "role_id");
ALTER TABLE "role_permission" ADD CONSTRAINT "role_permission_role_id_permission_id_key" UNIQUE ("role_id", "permission_id");
ALTER TABLE "user_course_progress" ADD CONSTRAINT "user_course_progress_user_id_course_id_key" UNIQUE ("user_id", "course_id");
ALTER TABLE "user_profile" ADD CONSTRAINT "user_profile_user_id_key" UNIQUE ("user_id");

-- =============================================
-- FOREIGN KEY CONSTRAINTS
-- =============================================

-- Organization-related foreign keys
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'access_level_organization_id_fkey') THEN
        ALTER TABLE "access_level" ADD CONSTRAINT "access_level_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization" ("organization_id") ON DELETE CASCADE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'course_organization_id_fkey') THEN
        ALTER TABLE "course" ADD CONSTRAINT "course_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization" ("organization_id") ON DELETE CASCADE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'exam_organization_id_fkey') THEN
        ALTER TABLE "exam" ADD CONSTRAINT "exam_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization" ("organization_id") ON DELETE CASCADE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'resource_organization_id_fkey') THEN
        ALTER TABLE "resource" ADD CONSTRAINT "resource_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization" ("organization_id") ON DELETE CASCADE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'subscription_organization_id_fkey') THEN
        ALTER TABLE "subscription" ADD CONSTRAINT "subscription_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization" ("organization_id") ON DELETE CASCADE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'topic_organization_id_fkey') THEN
        ALTER TABLE "topic" ADD CONSTRAINT "topic_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization" ("organization_id") ON DELETE CASCADE;
    END IF;
END $$;

-- User-Organization relationship foreign keys
DO $$ 
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_org_user_id_fkey') THEN
        ALTER TABLE "user_org" ADD CONSTRAINT "user_org_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "lms_user" ("user_id") ON DELETE CASCADE;
    END IF;
    
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'user_org_organization_id_fkey') THEN
        ALTER TABLE "user_org" ADD CONSTRAINT "user_org_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization" ("organization_id") ON DELETE CASCADE;
    END IF;
END $$;

-- User-related foreign keys
ALTER TABLE "assignment" ADD CONSTRAINT "assignment_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "course" ("course_id") ON DELETE CASCADE;
ALTER TABLE "career_objective" ADD CONSTRAINT "career_objective_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "lms_user" ("user_id") ON DELETE CASCADE;
ALTER TABLE "course" ADD CONSTRAINT "course_instructor_id_fkey" FOREIGN KEY ("instructor_id") REFERENCES "lms_user" ("user_id") ON DELETE SET NULL;
ALTER TABLE "course" ADD CONSTRAINT "course_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "lms_user" ("user_id") ON DELETE SET NULL;
ALTER TABLE "course" ADD CONSTRAINT "course_category_id_fkey" FOREIGN KEY ("category_id") REFERENCES "category" ("category_id") ON DELETE SET NULL;
ALTER TABLE "course_quiz" ADD CONSTRAINT "course_quiz_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "course" ("course_id") ON DELETE CASCADE;
ALTER TABLE "course_quiz_attempt" ADD CONSTRAINT "course_quiz_attempt_quiz_id_fkey" FOREIGN KEY ("quiz_id") REFERENCES "course_quiz" ("quiz_id") ON DELETE CASCADE;
ALTER TABLE "course_quiz_attempt" ADD CONSTRAINT "course_quiz_attempt_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "lms_user" ("user_id") ON DELETE CASCADE;
ALTER TABLE "course_quiz_question" ADD CONSTRAINT "course_quiz_question_quiz_id_fkey" FOREIGN KEY ("quiz_id") REFERENCES "course_quiz" ("quiz_id") ON DELETE CASCADE;
ALTER TABLE "course_quiz_response" ADD CONSTRAINT "course_quiz_response_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "course_quiz_attempt" ("attempt_id") ON DELETE CASCADE;
ALTER TABLE "course_quiz_response" ADD CONSTRAINT "course_quiz_response_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "course_quiz_question" ("question_id") ON DELETE CASCADE;
ALTER TABLE "employment_history" ADD CONSTRAINT "employment_history_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "lms_user" ("user_id") ON DELETE CASCADE;
ALTER TABLE "exam" ADD CONSTRAINT "exam_instructor_id_fkey" FOREIGN KEY ("instructor_id") REFERENCES "lms_user" ("user_id") ON DELETE SET NULL;
ALTER TABLE "exam" ADD CONSTRAINT "exam_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "lms_user" ("user_id") ON DELETE SET NULL;
ALTER TABLE "exam_attempt" ADD CONSTRAINT "exam_attempt_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "exam" ("exam_id") ON DELETE CASCADE;
ALTER TABLE "exam_attempt" ADD CONSTRAINT "exam_attempt_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "lms_user" ("user_id") ON DELETE CASCADE;
ALTER TABLE "exam_question" ADD CONSTRAINT "exam_question_exam_id_fkey" FOREIGN KEY ("exam_id") REFERENCES "exam" ("exam_id") ON DELETE CASCADE;
ALTER TABLE "exam_response" ADD CONSTRAINT "exam_response_attempt_id_fkey" FOREIGN KEY ("attempt_id") REFERENCES "exam_attempt" ("attempt_id") ON DELETE CASCADE;
ALTER TABLE "exam_response" ADD CONSTRAINT "exam_response_question_id_fkey" FOREIGN KEY ("question_id") REFERENCES "exam_question" ("question_id") ON DELETE CASCADE;
ALTER TABLE "learning_goal" ADD CONSTRAINT "learning_goal_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "lms_user" ("user_id") ON DELETE CASCADE;
ALTER TABLE "profile_question_answer" ADD CONSTRAINT "profile_question_answer_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "lms_user" ("user_id") ON DELETE CASCADE;
ALTER TABLE "resource" ADD CONSTRAINT "resource_uploaded_by_id_fkey" FOREIGN KEY ("uploaded_by_id") REFERENCES "lms_user" ("user_id") ON DELETE SET NULL;
ALTER TABLE "resource" ADD CONSTRAINT "resource_access_level_id_fkey" FOREIGN KEY ("access_level_id") REFERENCES "access_level" ("access_level_id") ON DELETE SET NULL;
ALTER TABLE "role_permission" ADD CONSTRAINT "role_permission_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "role" ("role_id") ON DELETE CASCADE;
ALTER TABLE "role_permission" ADD CONSTRAINT "role_permission_permission_id_fkey" FOREIGN KEY ("permission_id") REFERENCES "permission" ("permission_id") ON DELETE CASCADE;
ALTER TABLE "scorm_progress" ADD CONSTRAINT "scorm_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "lms_user" ("user_id") ON DELETE CASCADE;
ALTER TABLE "scorm_progress" ADD CONSTRAINT "scorm_progress_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "course" ("course_id") ON DELETE CASCADE;
ALTER TABLE "subscription" ADD CONSTRAINT "subscription_access_level_id_fkey" FOREIGN KEY ("access_level_id") REFERENCES "access_level" ("access_level_id") ON DELETE CASCADE;
ALTER TABLE "topic" ADD CONSTRAINT "topic_organization_id_fkey" FOREIGN KEY ("organization_id") REFERENCES "organization" ("organization_id") ON DELETE CASCADE;
ALTER TABLE "user_certification" ADD CONSTRAINT "user_certification_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "lms_user" ("user_id") ON DELETE CASCADE;
ALTER TABLE "user_certification" ADD CONSTRAINT "user_certification_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "course" ("course_id") ON DELETE CASCADE;
ALTER TABLE "user_course_progress" ADD CONSTRAINT "user_course_progress_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "lms_user" ("user_id") ON DELETE CASCADE;
ALTER TABLE "user_course_progress" ADD CONSTRAINT "user_course_progress_course_id_fkey" FOREIGN KEY ("course_id") REFERENCES "course" ("course_id") ON DELETE CASCADE;
ALTER TABLE "user_profile" ADD CONSTRAINT "user_profile_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "lms_user" ("user_id") ON DELETE CASCADE;
ALTER TABLE "user_role" ADD CONSTRAINT "user_role_user_id_fkey" FOREIGN KEY ("user_id") REFERENCES "lms_user" ("user_id") ON DELETE CASCADE;
ALTER TABLE "user_role" ADD CONSTRAINT "user_role_role_id_fkey" FOREIGN KEY ("role_id") REFERENCES "role" ("role_id") ON DELETE CASCADE;

-- =============================================
-- INDEXES FOR PERFORMANCE
-- =============================================

-- User indexes
CREATE INDEX IF NOT EXISTS "lms_user_email_idx" ON "lms_user" ("email");
CREATE INDEX IF NOT EXISTS "lms_user_username_idx" ON "lms_user" ("username");
CREATE INDEX IF NOT EXISTS "lms_user_status_idx" ON "lms_user" ("status");
CREATE INDEX IF NOT EXISTS "lms_user_created_at_idx" ON "lms_user" ("created_at");

-- Course indexes
CREATE INDEX IF NOT EXISTS "course_instructor_id_idx" ON "course" ("instructor_id");
CREATE INDEX IF NOT EXISTS "course_category_id_idx" ON "course" ("category_id");
CREATE INDEX IF NOT EXISTS "course_status_idx" ON "course" ("status");
CREATE INDEX IF NOT EXISTS "course_created_at_idx" ON "course" ("created_at");

-- Exam indexes
CREATE INDEX IF NOT EXISTS "exam_instructor_id_idx" ON "exam" ("instructor_id");
CREATE INDEX IF NOT EXISTS "exam_status_idx" ON "exam" ("status");
CREATE INDEX IF NOT EXISTS "exam_created_at_idx" ON "exam" ("created_at");

-- Resource indexes
CREATE INDEX IF NOT EXISTS "resource_uploaded_by_id_idx" ON "resource" ("uploaded_by_id");
CREATE INDEX IF NOT EXISTS "resource_is_public_idx" ON "resource" ("is_public");
CREATE INDEX IF NOT EXISTS "resource_created_at_idx" ON "resource" ("created_at");

-- Progress indexes
CREATE INDEX IF NOT EXISTS "user_course_progress_user_id_idx" ON "user_course_progress" ("user_id");
CREATE INDEX IF NOT EXISTS "user_course_progress_course_id_idx" ON "user_course_progress" ("course_id");
CREATE INDEX IF NOT EXISTS "scorm_progress_user_id_idx" ON "scorm_progress" ("user_id");
CREATE INDEX IF NOT EXISTS "scorm_progress_course_id_idx" ON "scorm_progress" ("course_id");

-- Quiz/Exam attempt indexes
CREATE INDEX IF NOT EXISTS "course_quiz_attempt_user_id_idx" ON "course_quiz_attempt" ("user_id");
CREATE INDEX IF NOT EXISTS "course_quiz_attempt_quiz_id_idx" ON "course_quiz_attempt" ("quiz_id");
CREATE INDEX IF NOT EXISTS "exam_attempt_user_id_idx" ON "exam_attempt" ("user_id");
CREATE INDEX IF NOT EXISTS "exam_attempt_exam_id_idx" ON "exam_attempt" ("exam_id");

-- =============================================
-- SAMPLE DATA FOR B2B SYSTEM
-- =============================================

-- Insert SuperAdmin role
INSERT INTO "role" ("role_id", "name", "description", "is_active", "created_at", "updated_at") 
VALUES ('123e4567-e89b-12d3-a456-426614174999', 'superadmin', 'Super Administrator with full system access', true, now(), now())
ON CONFLICT ("name") DO NOTHING;

-- Insert SuperAdmin user
INSERT INTO "lms_user" ("user_id", "first_name", "last_name", "username", "email", "password", "status", "created_at", "updated_at") 
VALUES ('123e4567-e89b-12d3-a456-426614174998', 'Super', 'Admin', 'superadmin', 'superadmin@nebula.com', '$2b$10$example.hash.here', 1, now(), now())
ON CONFLICT ("email") DO NOTHING;

-- Assign SuperAdmin role to user
INSERT INTO "user_role" ("user_role_id", "user_id", "role_id", "created_at") 
VALUES ('123e4567-e89b-12d3-a456-426614174997', '123e4567-e89b-12d3-a456-426614174998', '123e4567-e89b-12d3-a456-426614174999', now())
ON CONFLICT ("user_id", "role_id") DO NOTHING;

-- Sample Organization
INSERT INTO "organization" ("organization_id", "name", "email", "description", "status", "created_at", "updated_at") 
VALUES ('123e4567-e89b-12d3-a456-426614174000', 'Nebula LMS', 'contact@nebula.com', 'Main organization for Nebula LMS', 'active', now(), now())
ON CONFLICT ("name") DO NOTHING;

-- Sample Organization Admin
INSERT INTO "lms_user" ("user_id", "first_name", "last_name", "username", "email", "password", "status", "created_at", "updated_at") 
VALUES ('123e4567-e89b-12d3-a456-426614174001', 'John', 'Doe', 'johndoe', 'admin@nebula.com', '$2b$10$example.hash.here', 1, now(), now())
ON CONFLICT ("email") DO NOTHING;

-- Sample User-Organization relationship
INSERT INTO "user_org" ("user_org_id", "user_id", "organization_id", "is_admin", "role", "status", "joined_at", "created_at", "updated_at") 
VALUES ('123e4567-e89b-12d3-a456-426614174002', '123e4567-e89b-12d3-a456-426614174001', '123e4567-e89b-12d3-a456-426614174000', true, 'admin', 'active', now(), now(), now())
ON CONFLICT ("user_id", "organization_id") DO NOTHING;

-- =============================================
-- COMMENTS
-- =============================================

COMMENT ON TABLE "organization" IS 'Organizations in the B2B multi-tenant system';
COMMENT ON TABLE "user_org" IS 'Many-to-many relationship between users and organizations with admin roles';
COMMENT ON COLUMN "user_org"."is_admin" IS 'Whether the user is an admin of the organization';
COMMENT ON COLUMN "user_org"."role" IS 'Role within the organization (admin, editor, viewer, learner)';
COMMENT ON COLUMN "organization"."config" IS 'JSON configuration for organization-specific settings';
COMMENT ON COLUMN "organization"."status" IS 'Organization status (active, inactive, suspended)';

-- =============================================
-- END OF SCRIPT
-- =============================================

-- This script creates a complete database schema for Nebula LMS with B2B multi-tenant organization support
-- Run this script in pgAdmin4 or any PostgreSQL client to create the entire database structure
