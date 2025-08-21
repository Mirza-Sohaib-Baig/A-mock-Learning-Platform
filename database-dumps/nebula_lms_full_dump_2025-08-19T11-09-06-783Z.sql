-- Database dump created on 2025-08-19T11:09:07.069Z
-- Database: nebula_lms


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

-- Data for table: access_level
INSERT INTO "access_level" ("access_level_id", "name", "description", "rank", "organization_id", "monthly_price", "yearly_price", "monthly_stripe_link", "yearly_stripe_link", "test_monthly_stripe_link", "test_yearly_stripe_link", "monthly_price_id", "yearly_price_id", "test_monthly_price_id", "test_yearly_price_id", "created_at", "updated_at") VALUES ('123e4567-e89b-12d3-a456-426614174300', 'Free', 'Access to free and public resources', 0, '123e4567-e89b-12d3-a456-426614174000', '0.00', '0.00', NULL, NULL, NULL, NULL, 'live_price_TESTPRICE', 'live_yearly_TESTPRICE', 'price_TESTPRICE', 'yearly_TESTPRICE', Thu Jul 10 2025 18:33:31 GMT+0500 (Pakistan Standard Time), Thu Jul 10 2025 18:33:31 GMT+0500 (Pakistan Standard Time));
INSERT INTO "access_level" ("access_level_id", "name", "description", "rank", "organization_id", "monthly_price", "yearly_price", "monthly_stripe_link", "yearly_stripe_link", "test_monthly_stripe_link", "test_yearly_stripe_link", "monthly_price_id", "yearly_price_id", "test_monthly_price_id", "test_yearly_price_id", "created_at", "updated_at") VALUES ('123e4567-e89b-12d3-a456-426614174301', 'Core', 'Access to Core tier content', 1, '123e4567-e89b-12d3-a456-426614174000', '9.99', '99.99', 'https://buy.stripe.com/cN216Pb7w4XHaXu7sy', 'https://buy.stripe.com/eVa7vd2B0cq91mUaEL', 'https://buy.stripe.com/test_9AQdSc7yU2zZfnO8wz', 'https://buy.stripe.com/test_aEU15qdXigqPgrSeUW', 'price_1QWg6sLv5NejGO8GWiBZZmrh', 'price_1QZGrnLv5NejGO8Gq0JZE5eI', 'price_1QehKaLv5NejGO8GEPaUmk1G', 'price_1QehKaLv5NejGO8GAGFcA5ad', Thu Jul 10 2025 18:33:31 GMT+0500 (Pakistan Standard Time), Thu Jul 10 2025 18:33:31 GMT+0500 (Pakistan Standard Time));
INSERT INTO "access_level" ("access_level_id", "name", "description", "rank", "organization_id", "monthly_price", "yearly_price", "monthly_stripe_link", "yearly_stripe_link", "test_monthly_stripe_link", "test_yearly_stripe_link", "monthly_price_id", "yearly_price_id", "test_monthly_price_id", "test_yearly_price_id", "created_at", "updated_at") VALUES ('123e4567-e89b-12d3-a456-426614174302', 'Elevate', 'Career services and AI for career planning', 2, '123e4567-e89b-12d3-a456-426614174000', '14.99', '149.99', 'https://buy.stripe.com/6oEaHpa3s1Lve9G4gp', 'https://buy.stripe.com/6oEaHpa3s1Lve9G4gp', NULL, NULL, 'price_1QaluzLv5NejGO8Gs8wJuHMT', 'price_1QalkSLv5NejGO8GNckqfkBg', 'price_1ROP0fLv5NejGO8GOG2HmAz0', 'price_1ROhUbLv5NejGO8GTTc8ygPc', Thu Jul 10 2025 18:33:31 GMT+0500 (Pakistan Standard Time), Thu Jul 10 2025 18:33:31 GMT+0500 (Pakistan Standard Time));
INSERT INTO "access_level" ("access_level_id", "name", "description", "rank", "organization_id", "monthly_price", "yearly_price", "monthly_stripe_link", "yearly_stripe_link", "test_monthly_stripe_link", "test_yearly_stripe_link", "monthly_price_id", "yearly_price_id", "test_monthly_price_id", "test_yearly_price_id", "created_at", "updated_at") VALUES ('123e4567-e89b-12d3-a456-426614174303', 'Advance', 'Access to Advance tier content and workshops', 3, '123e4567-e89b-12d3-a456-426614174000', '19.99', '199.99', 'https://buy.stripe.com/aEUcPx2B01Lve9G4gq', 'https://buy.stripe.com/eVag1JdfEcq99Tq3cn', NULL, NULL, 'live_price_TESTPRICE', 'live_yearly_TESTPRICE', 'price_TESTPRICE', 'yearly_TESTPRICE', Thu Jul 10 2025 18:33:31 GMT+0500 (Pakistan Standard Time), Thu Jul 10 2025 18:33:31 GMT+0500 (Pakistan Standard Time));
INSERT INTO "access_level" ("access_level_id", "name", "description", "rank", "organization_id", "monthly_price", "yearly_price", "monthly_stripe_link", "yearly_stripe_link", "test_monthly_stripe_link", "test_yearly_stripe_link", "monthly_price_id", "yearly_price_id", "test_monthly_price_id", "test_yearly_price_id", "created_at", "updated_at") VALUES ('123e4567-e89b-12d3-a456-426614174304', 'Summit', 'Access to Summit tier content and exclusive benefits', 4, '123e4567-e89b-12d3-a456-426614174000', '24.99', '249.99', 'https://buy.stripe.com/6oEaHpcbA89TfdK14g', 'https://buy.stripe.com/3cs7vdgrQai13v2bIV', NULL, NULL, 'live_price_TESTPRICE', 'live_yearly_TESTPRICE', 'price_TESTPRICE', 'yearly_TESTPRICE', Thu Jul 10 2025 18:33:31 GMT+0500 (Pakistan Standard Time), Thu Jul 10 2025 18:33:31 GMT+0500 (Pakistan Standard Time));


-- Table: assignment
CREATE TABLE IF NOT EXISTS "assignment" (
  "assignment_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "title" character varying,
  "description" text,
  "due_date" timestamp without time zone,
  "course_id" uuid NOT NULL,
  "assignment_location" character varying
);

-- Data for table: assignment
INSERT INTO "assignment" ("assignment_id", "title", "description", "due_date", "course_id", "assignment_location") VALUES ('f62f40ac-a52e-413f-9c7d-3d011656848c', 'HOMEWORK-Python-Basics', 'Complete exercises covering variables, data types, and control structures.', Wed Jan 15 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'b1759a1b-10ba-4c29-92b4-24719c74fc53', NULL);
INSERT INTO "assignment" ("assignment_id", "title", "description", "due_date", "course_id", "assignment_location") VALUES ('5b0f6fae-18d8-4a43-b993-c2e398cf15b5', 'PROJECT-Python-Mini-Project', 'Develop a simple Python application demonstrating functions and file handling.', Fri Jan 31 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'b1759a1b-10ba-4c29-92b4-24719c74fc53', NULL);
INSERT INTO "assignment" ("assignment_id", "title", "description", "due_date", "course_id", "assignment_location") VALUES ('dd55eaf2-d8f2-4d0f-ae86-395506586a15', 'HOMEWORK-Resilience-Reflection', 'Write a reflection on resilience strategies covered in Module 1.', Mon Jan 20 2025 00:00:00 GMT+0500 (Pakistan Standard Time), '123e4567-e89b-12d3-a456-426614174022', NULL);
INSERT INTO "assignment" ("assignment_id", "title", "description", "due_date", "course_id", "assignment_location") VALUES ('85049e79-b4be-4aec-8f68-009fc53b3d0a', 'PROJECT-Resilience-Plan', 'Develop a personalized resilience plan based on course learnings.', Fri Jan 31 2025 00:00:00 GMT+0500 (Pakistan Standard Time), '123e4567-e89b-12d3-a456-426614174022', NULL);
INSERT INTO "assignment" ("assignment_id", "title", "description", "due_date", "course_id", "assignment_location") VALUES ('88aced30-cf4a-47a2-89c5-97d602ddbf33', 'HOMEWORK-Automation-Concepts', 'Answer questions on basic automation concepts and tools.', Wed Jan 22 2025 00:00:00 GMT+0500 (Pakistan Standard Time), '323430c1-7340-403c-a52b-664a60000f61', NULL);
INSERT INTO "assignment" ("assignment_id", "title", "description", "due_date", "course_id", "assignment_location") VALUES ('49ab21a7-ba1c-4276-bb93-7b838d376fea', 'PROJECT-Automation-Basic', 'Implement a basic automation script for a repetitive task.', Wed Jan 22 2025 00:00:00 GMT+0500 (Pakistan Standard Time), '323430c1-7340-403c-a52b-664a60000f61', NULL);
INSERT INTO "assignment" ("assignment_id", "title", "description", "due_date", "course_id", "assignment_location") VALUES ('52345e9f-a9be-45ec-a170-4dbd0360c835', 'PROJECT-Automation-Solution', 'Design a simple automation solution for a hypothetical business scenario.', Wed Feb 05 2025 00:00:00 GMT+0500 (Pakistan Standard Time), '323430c1-7340-403c-a52b-664a60000f61', NULL);
INSERT INTO "assignment" ("assignment_id", "title", "description", "due_date", "course_id", "assignment_location") VALUES ('0307b3b4-5baf-402a-968a-060504bdb9b2', 'HOMEWORK-HTML-About-Me', 'Create an HTML page introducing yourself.', Sat Jan 18 2025 00:00:00 GMT+0500 (Pakistan Standard Time), '123e4567-e89b-12d3-a456-426614174022', NULL);
INSERT INTO "assignment" ("assignment_id", "title", "description", "due_date", "course_id", "assignment_location") VALUES ('0a7d0827-c475-4048-9f37-7dc3a55d5472', 'PROJECT-Fullstack-App', 'Develop a basic fullstack web application using Node.js and React.', Mon Feb 10 2025 00:00:00 GMT+0500 (Pakistan Standard Time), '123e4567-e89b-12d3-a456-426614174022', NULL);
INSERT INTO "assignment" ("assignment_id", "title", "description", "due_date", "course_id", "assignment_location") VALUES ('25395a48-ca4f-4581-b1a4-ed1fc7d16943', 'HOMEWORK-Engineering-Basics', 'Complete exercises on the software engineering lifecycle.', Wed Jan 15 2025 00:00:00 GMT+0500 (Pakistan Standard Time), '27aea12c-6014-479b-96e2-bd3f5e6ed311', NULL);
INSERT INTO "assignment" ("assignment_id", "title", "description", "due_date", "course_id", "assignment_location") VALUES ('27498b25-6955-48f4-905e-001c08d5a718', 'PROJECT-Engineering-Diagram', 'Create a diagram of a software system architecture.', Sat Jan 25 2025 00:00:00 GMT+0500 (Pakistan Standard Time), '27aea12c-6014-479b-96e2-bd3f5e6ed311', NULL);
INSERT INTO "assignment" ("assignment_id", "title", "description", "due_date", "course_id", "assignment_location") VALUES ('6d127237-30fd-4734-8533-1ac97f68f95a', 'TEST-HOMEWORK-Demo', 'A test assignment for demonstration purposes.', Fri Jan 10 2025 00:00:00 GMT+0500 (Pakistan Standard Time), '123e4567-e89b-12d3-a456-426614174022', NULL);


-- Table: assignment_instance
CREATE TABLE IF NOT EXISTS "assignment_instance" (
  "instance_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "assignment_id" uuid,
  "user_id" uuid,
  "upload_url" text,
  "timestamp" timestamp without time zone,
  "score" integer
);


-- Table: attachments
CREATE TABLE IF NOT EXISTS "attachments" (
  "attachment_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "original_name" character varying NOT NULL,
  "file_name" character varying NOT NULL,
  "file_path" character varying NOT NULL,
  "mime_type" character varying NOT NULL,
  "file_size" bigint NOT NULL,
  "type" USER-DEFINED NOT NULL DEFAULT 'other'::attachments_type_enum,
  "attachable_type" character varying NOT NULL,
  "attachable_id" uuid NOT NULL,
  "field" character varying,
  "uploaded_by_id" uuid NOT NULL,
  "download_count" integer NOT NULL DEFAULT 0,
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Data for table: attachments
INSERT INTO "attachments" ("attachment_id", "original_name", "file_name", "file_path", "mime_type", "file_size", "type", "attachable_type", "attachable_id", "field", "uploaded_by_id", "download_count", "is_active", "created_at", "updated_at") VALUES ('fa25bbf5-48b6-48fd-8308-df1fd6a37f24', 'images.jpeg', 'd8d54ce7-7767-4e35-ab3d-7bc8ad769c49.jpeg', 'uploads\resource/d8d54ce7-7767-4e35-ab3d-7bc8ad769c49.jpeg', 'image/jpeg', '9581', 'image', 'Resource', '97a0e445-7855-4b81-8cef-bddd448e06ed', 'image', 'c2da153e-95e0-4232-be8c-ef3114822f8f', 0, true, Wed Jul 30 2025 19:23:03 GMT+0500 (Pakistan Standard Time), Wed Jul 30 2025 19:23:03 GMT+0500 (Pakistan Standard Time));
INSERT INTO "attachments" ("attachment_id", "original_name", "file_name", "file_path", "mime_type", "file_size", "type", "attachable_type", "attachable_id", "field", "uploaded_by_id", "download_count", "is_active", "created_at", "updated_at") VALUES ('22616148-0dc6-4b02-9bc6-e49e103fc0f9', 'images.jpeg', 'd79f7a85-58b0-4dca-8d17-3f279e582618.jpeg', 'uploads/resource/d79f7a85-58b0-4dca-8d17-3f279e582618.jpeg', 'image/jpeg', '9581', 'image', 'Resource', '881cdcdb-2d67-43b2-92bd-f29dbcb94bb3', 'image', 'ad25d8e1-274d-4dfa-8fdb-2f28a985749f', 0, false, Wed Jul 30 2025 20:19:38 GMT+0500 (Pakistan Standard Time), Wed Jul 30 2025 21:00:37 GMT+0500 (Pakistan Standard Time));
INSERT INTO "attachments" ("attachment_id", "original_name", "file_name", "file_path", "mime_type", "file_size", "type", "attachable_type", "attachable_id", "field", "uploaded_by_id", "download_count", "is_active", "created_at", "updated_at") VALUES ('d39575c7-0bd2-45b3-b0ac-2bf281051542', 'd79f7a85-58b0-4dca-8d17-3f279e582618.jpeg', 'e4577847-929a-4d9e-9d40-aa33d26596a3.jpeg', 'uploads/resource/e4577847-929a-4d9e-9d40-aa33d26596a3.jpeg', 'image/jpeg', '9581', 'image', 'Resource', '881cdcdb-2d67-43b2-92bd-f29dbcb94bb3', 'image', 'c2da153e-95e0-4232-be8c-ef3114822f8f', 0, true, Wed Jul 30 2025 21:00:37 GMT+0500 (Pakistan Standard Time), Wed Jul 30 2025 21:00:37 GMT+0500 (Pakistan Standard Time));
INSERT INTO "attachments" ("attachment_id", "original_name", "file_name", "file_path", "mime_type", "file_size", "type", "attachable_type", "attachable_id", "field", "uploaded_by_id", "download_count", "is_active", "created_at", "updated_at") VALUES ('ea6c6351-8bc5-443d-b2ae-54da64013856', 'images.jpeg', 'f32d98be-99c8-4522-bbf8-d39dbe9eef9b.jpeg', 'uploads/resource/f32d98be-99c8-4522-bbf8-d39dbe9eef9b.jpeg', 'image/jpeg', '9581', 'image', 'Resource', '050829fc-516a-4ddc-8ceb-76e5588fcd55', 'image', 'c2da153e-95e0-4232-be8c-ef3114822f8f', 0, true, Fri Aug 01 2025 17:15:57 GMT+0500 (Pakistan Standard Time), Fri Aug 01 2025 17:15:57 GMT+0500 (Pakistan Standard Time));
INSERT INTO "attachments" ("attachment_id", "original_name", "file_name", "file_path", "mime_type", "file_size", "type", "attachable_type", "attachable_id", "field", "uploaded_by_id", "download_count", "is_active", "created_at", "updated_at") VALUES ('4fa5d7f0-64fe-4696-bc07-762c40355b2d', 'images.jpeg', '168558f0-a7c0-4cb0-b53f-33590d584e7d.jpeg', 'uploads/resource/168558f0-a7c0-4cb0-b53f-33590d584e7d.jpeg', 'image/jpeg', '9581', 'image', 'Resource', 'c2d2f33d-1b1a-4355-a448-8e2e2916832c', 'image', 'c2da153e-95e0-4232-be8c-ef3114822f8f', 0, true, Fri Aug 01 2025 17:44:07 GMT+0500 (Pakistan Standard Time), Fri Aug 01 2025 17:44:07 GMT+0500 (Pakistan Standard Time));
INSERT INTO "attachments" ("attachment_id", "original_name", "file_name", "file_path", "mime_type", "file_size", "type", "attachable_type", "attachable_id", "field", "uploaded_by_id", "download_count", "is_active", "created_at", "updated_at") VALUES ('25531cc3-2571-4bed-b482-3155de8c3a23', 'Screenshot_18.png', '8a0b449b-ae59-4bb1-a72c-d88034d06ff4.png', 'uploads/resource/8a0b449b-ae59-4bb1-a72c-d88034d06ff4.png', 'image/png', '259418', 'image', 'Resource', '8ed05875-0b9b-42ac-92b0-15f33add442e', 'image', 'c2da153e-95e0-4232-be8c-ef3114822f8f', 0, false, Fri Aug 01 2025 18:05:06 GMT+0500 (Pakistan Standard Time), Fri Aug 08 2025 18:13:00 GMT+0500 (Pakistan Standard Time));
INSERT INTO "attachments" ("attachment_id", "original_name", "file_name", "file_path", "mime_type", "file_size", "type", "attachable_type", "attachable_id", "field", "uploaded_by_id", "download_count", "is_active", "created_at", "updated_at") VALUES ('9c355efc-ddf0-44ff-b678-17358b251bfc', 'istockphoto-1451316016-612x612.jpg', 'b713291c-f606-4e95-bf4d-237800da9d59.jpg', 'uploads/resource/b713291c-f606-4e95-bf4d-237800da9d59.jpg', 'image/jpeg', '35097', 'image', 'Resource', '8ed05875-0b9b-42ac-92b0-15f33add442e', 'image', 'c2da153e-95e0-4232-be8c-ef3114822f8f', 0, true, Fri Aug 08 2025 18:13:00 GMT+0500 (Pakistan Standard Time), Fri Aug 08 2025 18:13:00 GMT+0500 (Pakistan Standard Time));


-- Table: career_objectives
CREATE TABLE IF NOT EXISTS "career_objectives" (
  "id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL,
  "title" character varying NOT NULL,
  "description" text,
  "progress_percentage" integer NOT NULL DEFAULT 0,
  "is_completed" boolean NOT NULL DEFAULT false,
  "sort_order" integer NOT NULL DEFAULT 1,
  "created_at" timestamp without time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp without time zone NOT NULL DEFAULT now()
);


-- Table: categories
CREATE TABLE IF NOT EXISTS "categories" (
  "category_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "name" character varying NOT NULL,
  "description" character varying,
  "type" USER-DEFINED NOT NULL DEFAULT 'general'::categories_type_enum,
  "color" character varying,
  "icon" character varying,
  "sort_order" integer NOT NULL DEFAULT 0,
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Data for table: categories
INSERT INTO "categories" ("category_id", "name", "description", "type", "color", "icon", "sort_order", "is_active", "created_at", "updated_at") VALUES ('e6d598e2-ddf0-4f8a-bfdb-f56767be7411', 'Technology', 'Technology related resources', 'resource', '#3B82F6', 'computer', 1, true, Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time), Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time));
INSERT INTO "categories" ("category_id", "name", "description", "type", "color", "icon", "sort_order", "is_active", "created_at", "updated_at") VALUES ('bb178813-15b6-4d41-9927-8e6953ca072d', 'Science', 'Science related resources', 'resource', '#10B981', 'flask', 2, true, Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time), Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time));
INSERT INTO "categories" ("category_id", "name", "description", "type", "color", "icon", "sort_order", "is_active", "created_at", "updated_at") VALUES ('852ea31d-8490-4a32-8243-921c3cffe509', 'Mathematics', 'Mathematics related resources', 'resource', '#F59E0B', 'calculator', 3, true, Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time), Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time));
INSERT INTO "categories" ("category_id", "name", "description", "type", "color", "icon", "sort_order", "is_active", "created_at", "updated_at") VALUES ('1da14859-fbcb-410f-9e86-3aad7c8baeb5', 'Programming', 'Programming related resources', 'resource', '#8B5CF6', 'code', 4, true, Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time), Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time));
INSERT INTO "categories" ("category_id", "name", "description", "type", "color", "icon", "sort_order", "is_active", "created_at", "updated_at") VALUES ('b8974ae2-0d63-4c4d-97b5-4de5cd298484', 'Literature', 'Literature related resources', 'resource', '#EF4444', 'book', 5, true, Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time), Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time));
INSERT INTO "categories" ("category_id", "name", "description", "type", "color", "icon", "sort_order", "is_active", "created_at", "updated_at") VALUES ('7d065886-7dcf-4a0e-bca8-34e137e0ae21', 'History', 'History related resources', 'resource', '#6B7280', 'landmark', 6, true, Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time), Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time));
INSERT INTO "categories" ("category_id", "name", "description", "type", "color", "icon", "sort_order", "is_active", "created_at", "updated_at") VALUES ('70702ed1-4502-4f79-883f-a5fc7efaa7ce', 'Geography', 'Geography related resources', 'resource', '#059669', 'globe', 7, true, Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time), Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time));
INSERT INTO "categories" ("category_id", "name", "description", "type", "color", "icon", "sort_order", "is_active", "created_at", "updated_at") VALUES ('41a1f58e-3bb4-4203-8db6-097acfced350', 'Physics', 'Physics related resources', 'resource', '#DC2626', 'atom', 8, true, Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time), Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time));
INSERT INTO "categories" ("category_id", "name", "description", "type", "color", "icon", "sort_order", "is_active", "created_at", "updated_at") VALUES ('6ca5500e-5831-4697-8758-3e6641997638', 'Chemistry', 'Chemistry related resources', 'resource', '#7C3AED', 'test-tube', 9, true, Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time), Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time));
INSERT INTO "categories" ("category_id", "name", "description", "type", "color", "icon", "sort_order", "is_active", "created_at", "updated_at") VALUES ('f6b4361d-306c-4c0a-ad04-5c1550dd14e3', 'Biology', 'Biology related resources', 'resource', '#16A34A', 'dna', 10, true, Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time), Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time));
INSERT INTO "categories" ("category_id", "name", "description", "type", "color", "icon", "sort_order", "is_active", "created_at", "updated_at") VALUES ('d53c37dd-aef6-4bf1-85ea-b3db80fe55b0', 'Computer Science', 'Computer Science related resources', 'resource', '#2563EB', 'laptop', 11, true, Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time), Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time));
INSERT INTO "categories" ("category_id", "name", "description", "type", "color", "icon", "sort_order", "is_active", "created_at", "updated_at") VALUES ('2f4a3632-b750-45a7-b240-819b10d68798', 'Business', 'Business related resources', 'resource', '#9333EA', 'briefcase', 12, true, Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time), Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time));
INSERT INTO "categories" ("category_id", "name", "description", "type", "color", "icon", "sort_order", "is_active", "created_at", "updated_at") VALUES ('bae62dcf-b67c-4292-bbb8-5edf1089b626', 'Economics', 'Economics related resources', 'resource', '#EA580C', 'chart-line', 13, true, Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time), Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time));
INSERT INTO "categories" ("category_id", "name", "description", "type", "color", "icon", "sort_order", "is_active", "created_at", "updated_at") VALUES ('7e875ea2-ce55-45a9-b28a-aa76a499a423', 'Psychology', 'Psychology related resources', 'resource', '#DB2777', 'brain', 14, true, Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time), Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time));
INSERT INTO "categories" ("category_id", "name", "description", "type", "color", "icon", "sort_order", "is_active", "created_at", "updated_at") VALUES ('4d49c815-fd4d-4a99-ac25-59dc9cfeb9f9', 'Sociology', 'Sociology related resources', 'resource', '#0891B2', 'users', 15, true, Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time), Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time));
INSERT INTO "categories" ("category_id", "name", "description", "type", "color", "icon", "sort_order", "is_active", "created_at", "updated_at") VALUES ('933f040d-59a2-443f-ab27-c6c831324f39', 'Other', 'Other resources', 'resource', '#6B7280', 'ellipsis', 16, true, Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time), Wed Jul 30 2025 15:05:47 GMT+0500 (Pakistan Standard Time));


-- Table: certification
CREATE TABLE IF NOT EXISTS "certification" (
  "certification_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "title" character varying NOT NULL,
  "description" text,
  "image_url" text,
  "template_pdf_url" text,
  "type" character varying,
  "course_id" uuid,
  "public_course_id" character varying
);

-- Data for table: certification
INSERT INTO "certification" ("certification_id", "title", "description", "image_url", "template_pdf_url", "type", "course_id", "public_course_id") VALUES ('123e4567-e89b-12d3-a456-426614175200', 'Completion - Python Programming', 'Awarded for successfully completing the Python Programming course', 'https://lms-images.nyc3.digitaloceanspaces.com/gold-badge.png', 'https://edu-space.nyc3.digitaloceanspaces.com/certifications/python_completion.pdf', 'completion', 'b1759a1b-10ba-4c29-92b4-24719c74fc53', '376ddd47-7bb4-4e5b-9fef-101c3839c212');
INSERT INTO "certification" ("certification_id", "title", "description", "image_url", "template_pdf_url", "type", "course_id", "public_course_id") VALUES ('123e4567-e89b-12d3-a456-426614175201', 'Completion - Test Curriculum', 'Awarded for successfully completing the Resilience Training course', 'https://lms-images.nyc3.digitaloceanspaces.com/gold-badge.png', 'https://edu-space.nyc3.digitaloceanspaces.com/certifications/resilience_completion.pdf', 'completion', '123e4567-e89b-12d3-a456-426614174022', 'test-curriculum');
INSERT INTO "certification" ("certification_id", "title", "description", "image_url", "template_pdf_url", "type", "course_id", "public_course_id") VALUES ('123e4567-e89b-12d3-a456-426614175202', 'Completion - Software Engineering', 'Awarded for successfully completing the Introduction to Software Engineering course', 'https://lms-images.nyc3.digitaloceanspaces.com/Full-Stack-Cert.png', 'https://edu-space.nyc3.digitaloceanspaces.com/certifications/software_engineering_completion.pdf', 'completion', '323430c1-7340-403c-a52b-664a60000f61', '1243e4fe-b3d3-4ba9-9e95-af8f21111806');
INSERT INTO "certification" ("certification_id", "title", "description", "image_url", "template_pdf_url", "type", "course_id", "public_course_id") VALUES ('123e4567-e89b-12d3-a456-426614175203', 'Completion - WCTD Hackathon', 'Awarded for successfully completing the Fullstack Coding Bootcamp course', 'https://lms-images.nyc3.digitaloceanspaces.com/gold-badge.png', 'https://edu-space.nyc3.digitaloceanspaces.com/certifications/fullstack_bootcamp_completion.pdf', 'completion', '27aea12c-6014-479b-96e2-bd3f5e6ed311', '53644f7c-a871-4a20-9a6e-281b4ad01def');
INSERT INTO "certification" ("certification_id", "title", "description", "image_url", "template_pdf_url", "type", "course_id", "public_course_id") VALUES ('123e4567-e89b-12d3-a456-426614175204', 'Completion - Introduction to Software Engineering', 'Awarded for successfully completing the Introduction to Software Engineering course', 'https://lms-images.nyc3.digitaloceanspaces.com/Web-Dev-Fundamentals-Cert.png', 'https://edu-space.nyc3.digitaloceanspaces.com/certifications/software_engineering_completion.pdf', 'completion', 'b1759a1b-10ba-4c29-92b4-24719c74fc53', '376ddd47-7bb4-4e5b-9fef-101c3839c212');
INSERT INTO "certification" ("certification_id", "title", "description", "image_url", "template_pdf_url", "type", "course_id", "public_course_id") VALUES ('123e4567-e89b-12d3-a456-426614175205', 'Completion - Test Curriculum', 'Awarded for successfully completing the Test Curriculum course', 'https://lms-images.nyc3.digitaloceanspaces.com/gold-badge.png', 'https://edu-space.nyc3.digitaloceanspaces.com/certifications/test_curriculum_completion.pdf', 'completion', '123e4567-e89b-12d3-a456-426614174022', 'test-curriculum');


-- Table: certification_instance
CREATE TABLE IF NOT EXISTS "certification_instance" (
  "instance_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "certification_id" uuid,
  "user_id" uuid,
  "timestamp" timestamp without time zone,
  "questions" jsonb,
  "responses" jsonb,
  "score" integer
);

-- Data for table: certification_instance
INSERT INTO "certification_instance" ("instance_id", "certification_id", "user_id", "timestamp", "questions", "responses", "score") VALUES ('123e4567-e89b-12d3-a456-426614175300', '123e4567-e89b-12d3-a456-426614175205', '123e4567-e89b-12d3-a456-426614175001', Sun Jan 05 2025 00:00:00 GMT+0500 (Pakistan Standard Time), NULL, NULL, 100);
INSERT INTO "certification_instance" ("instance_id", "certification_id", "user_id", "timestamp", "questions", "responses", "score") VALUES ('123e4567-e89b-12d3-a456-426614175301', '123e4567-e89b-12d3-a456-426614175201', '123e4567-e89b-12d3-a456-426614175001', Fri Jan 10 2025 00:00:00 GMT+0500 (Pakistan Standard Time), NULL, NULL, 98);
INSERT INTO "certification_instance" ("instance_id", "certification_id", "user_id", "timestamp", "questions", "responses", "score") VALUES ('123e4567-e89b-12d3-a456-426614175302', '123e4567-e89b-12d3-a456-426614175202', '123e4567-e89b-12d3-a456-426614175002', Wed Jan 08 2025 00:00:00 GMT+0500 (Pakistan Standard Time), NULL, NULL, 95);
INSERT INTO "certification_instance" ("instance_id", "certification_id", "user_id", "timestamp", "questions", "responses", "score") VALUES ('123e4567-e89b-12d3-a456-426614175303', '123e4567-e89b-12d3-a456-426614175203', '123e4567-e89b-12d3-a456-426614175002', Sun Jan 12 2025 00:00:00 GMT+0500 (Pakistan Standard Time), NULL, NULL, 93);
INSERT INTO "certification_instance" ("instance_id", "certification_id", "user_id", "timestamp", "questions", "responses", "score") VALUES ('123e4567-e89b-12d3-a456-426614175304', '123e4567-e89b-12d3-a456-426614175200', '123e4567-e89b-12d3-a456-426614175003', Fri Jan 10 2025 00:00:00 GMT+0500 (Pakistan Standard Time), NULL, NULL, 85);
INSERT INTO "certification_instance" ("instance_id", "certification_id", "user_id", "timestamp", "questions", "responses", "score") VALUES ('123e4567-e89b-12d3-a456-426614175305', '123e4567-e89b-12d3-a456-426614175202', '123e4567-e89b-12d3-a456-426614175004', Sat Jan 11 2025 00:00:00 GMT+0500 (Pakistan Standard Time), NULL, NULL, 88);
INSERT INTO "certification_instance" ("instance_id", "certification_id", "user_id", "timestamp", "questions", "responses", "score") VALUES ('123e4567-e89b-12d3-a456-426614175306', '123e4567-e89b-12d3-a456-426614175202', '123e4567-e89b-12d3-a456-426614175005', Mon Jan 13 2025 00:00:00 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL);
INSERT INTO "certification_instance" ("instance_id", "certification_id", "user_id", "timestamp", "questions", "responses", "score") VALUES ('123e4567-e89b-12d3-a456-426614175307', '123e4567-e89b-12d3-a456-426614175203', '123e4567-e89b-12d3-a456-426614175006', Wed Jan 15 2025 00:00:00 GMT+0500 (Pakistan Standard Time), NULL, NULL, 75);
INSERT INTO "certification_instance" ("instance_id", "certification_id", "user_id", "timestamp", "questions", "responses", "score") VALUES ('123e4567-e89b-12d3-a456-426614175308', '123e4567-e89b-12d3-a456-426614175205', '123e4567-e89b-12d3-a456-426614175007', Thu Jul 10 2025 18:33:32 GMT+0500 (Pakistan Standard Time), NULL, NULL, 100);


-- Table: course
CREATE TABLE IF NOT EXISTS "course" (
  "course_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "instructor_id" uuid,
  "title" character varying,
  "description" text,
  "bucket_url" text,
  "delivery_mode" character varying,
  "github_repo_url" text,
  "date_created" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now(),
  "image_url" text,
  "duration" integer DEFAULT 0,
  "level" character varying,
  "language" character varying
);

-- Data for table: course
INSERT INTO "course" ("course_id", "instructor_id", "title", "description", "bucket_url", "delivery_mode", "github_repo_url", "date_created", "updated_at", "image_url", "duration", "level", "language") VALUES ('123e4567-e89b-12d3-a456-426614174022', '123e4567-e89b-12d3-a456-426614175001', 'Test Curriculum', 'This is a test curriculum course for demonstration purposes.', 'https://test-curriculum.nyc3.digitaloceanspaces.com', NULL, 'https://github.com/example/test-curriculum-repo', Fri Aug 18 2023 12:00:00 GMT+0500 (Pakistan Standard Time), Fri Feb 14 2025 20:00:36 GMT+0500 (Pakistan Standard Time), 'https://lms-course-images.nyc3.digitaloceanspaces.com/AdobeStock_254307585.jpeg', 0, NULL, NULL);
INSERT INTO "course" ("course_id", "instructor_id", "title", "description", "bucket_url", "delivery_mode", "github_repo_url", "date_created", "updated_at", "image_url", "duration", "level", "language") VALUES ('27aea12c-6014-479b-96e2-bd3f5e6ed311', '123e4567-e89b-12d3-a456-426614175001', 'WCTD Hackathon', 'WCTD Hackathon. Learn HTML, CSS and JavaScript', 'https://wctd-hackathon.nyc3.digitaloceanspaces.com', NULL, 'https://github.com/Nebula-Academy/wctd-hackathon-lms', Fri Feb 21 2025 22:02:12 GMT+0500 (Pakistan Standard Time), Mon Feb 24 2025 14:47:01 GMT+0500 (Pakistan Standard Time), 'https://lms-course-images.nyc3.digitaloceanspaces.com/cm7fbgnt0000003l8dj374krv-AdobeStock_514907168.jpeg', 16, 'Beginner', 'English');
INSERT INTO "course" ("course_id", "instructor_id", "title", "description", "bucket_url", "delivery_mode", "github_repo_url", "date_created", "updated_at", "image_url", "duration", "level", "language") VALUES ('323430c1-7340-403c-a52b-664a60000f61', '123e4567-e89b-12d3-a456-426614175001', 'Software Engineering', 'Full Stack Software Engineering Course.', 'https://software-engineering.nyc3.digitaloceanspaces.com', NULL, 'https://github.com/Nebula-Academy/SE-curriculum-lms', Fri Feb 14 2025 20:07:04 GMT+0500 (Pakistan Standard Time), Fri Feb 21 2025 22:27:29 GMT+0500 (Pakistan Standard Time), 'https://lms-course-images.nyc3.digitaloceanspaces.com/cm7di6a69000003jobd8k7jgt-Asset 1.png', 305, 'Beginner', 'English');
INSERT INTO "course" ("course_id", "instructor_id", "title", "description", "bucket_url", "delivery_mode", "github_repo_url", "date_created", "updated_at", "image_url", "duration", "level", "language") VALUES ('b1759a1b-10ba-4c29-92b4-24719c74fc53', '123e4567-e89b-12d3-a456-426614175001', 'Python Data Analysis', 'Learn Python for Data Analysis. Learn Pandas, NumPy, and Matplotlib.', 'https://python-curriculum-lms.nyc3.digitaloceanspaces.com', NULL, 'https://github.com/Nebula-Academy/new-lms-project', Fri Feb 14 2025 20:14:47 GMT+0500 (Pakistan Standard Time), Thu Feb 27 2025 21:31:41 GMT+0500 (Pakistan Standard Time), 'https://lms-course-images.nyc3.digitaloceanspaces.com/cm9x024d30002msu0g3grci97-Python-course.png', 80, 'Intermediate', 'English');
INSERT INTO "course" ("course_id", "instructor_id", "title", "description", "bucket_url", "delivery_mode", "github_repo_url", "date_created", "updated_at", "image_url", "duration", "level", "language") VALUES ('1132c348-5862-4945-be0d-c1ce980f5d09', NULL, 'Course 1', 'Course Description', 'testssas.com', 'Online', 'sasasasa', Tue Jul 29 2025 14:42:32 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 14:42:32 GMT+0500 (Pakistan Standard Time), NULL, 120, 'Intermediate', 'English');


-- Table: course_comments
CREATE TABLE IF NOT EXISTS "course_comments" (
  "comment_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "course_id" uuid NOT NULL,
  "user_id" uuid NOT NULL,
  "comment_text" text NOT NULL,
  "is_approved" boolean,
  "approved_by" uuid,
  "approved_at" timestamp without time zone,
  "rejected_reason" text,
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);


-- Table: course_progress
CREATE TABLE IF NOT EXISTS "course_progress" (
  "progress_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid,
  "course_id" uuid,
  "public_course_id" character varying,
  "progress_details" jsonb,
  "last_accessed" timestamp without time zone
);

-- Data for table: course_progress
INSERT INTO "course_progress" ("progress_id", "user_id", "course_id", "public_course_id", "progress_details", "last_accessed") VALUES ('b86aaab3-b819-49f0-95de-b3306a57f496', '123e4567-e89b-12d3-a456-426614175003', 'b1759a1b-10ba-4c29-92b4-24719c74fc53', '376ddd47-7bb4-4e5b-9fef-101c3839c212', [object Object], Thu Jan 02 2025 00:00:00 GMT+0500 (Pakistan Standard Time));
INSERT INTO "course_progress" ("progress_id", "user_id", "course_id", "public_course_id", "progress_details", "last_accessed") VALUES ('65f66029-ce8e-4772-b5a3-bfe7c280c503', '123e4567-e89b-12d3-a456-426614175004', '323430c1-7340-403c-a52b-664a60000f61', '1243e4fe-b3d3-4ba9-9e95-af8f21111806', [object Object], Wed Jan 01 2025 00:00:00 GMT+0500 (Pakistan Standard Time));
INSERT INTO "course_progress" ("progress_id", "user_id", "course_id", "public_course_id", "progress_details", "last_accessed") VALUES ('022bb665-84e8-49f4-97dc-9596f721c62c', '123e4567-e89b-12d3-a456-426614175004', '123e4567-e89b-12d3-a456-426614174022', 'test-curriculum', [object Object], Wed Jan 01 2025 00:00:00 GMT+0500 (Pakistan Standard Time));
INSERT INTO "course_progress" ("progress_id", "user_id", "course_id", "public_course_id", "progress_details", "last_accessed") VALUES ('c61325e9-5e11-4e3d-97c8-22e155b9c49a', '123e4567-e89b-12d3-a456-426614175006', '323430c1-7340-403c-a52b-664a60000f61', '1243e4fe-b3d3-4ba9-9e95-af8f21111806', [object Object], Thu Jan 02 2025 00:00:00 GMT+0500 (Pakistan Standard Time));
INSERT INTO "course_progress" ("progress_id", "user_id", "course_id", "public_course_id", "progress_details", "last_accessed") VALUES ('3b3cf78f-0099-47b5-9619-22c2653df601', '123e4567-e89b-12d3-a456-426614175007', '123e4567-e89b-12d3-a456-426614174022', 'test-curriculum', [object Object], Thu Jul 10 2025 18:33:31 GMT+0500 (Pakistan Standard Time));


-- Table: drizzle_migrations
CREATE TABLE IF NOT EXISTS "drizzle_migrations" (
  "id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "hash" text NOT NULL,
  "applied_at" timestamp without time zone DEFAULT now()
);


-- Table: employment_history
CREATE TABLE IF NOT EXISTS "employment_history" (
  "id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL,
  "job_title" character varying NOT NULL,
  "company_name" character varying NOT NULL,
  "employment_type" character varying NOT NULL,
  "work_mode" character varying NOT NULL,
  "start_date" date NOT NULL,
  "end_date" date,
  "is_current" boolean NOT NULL DEFAULT false,
  "location" character varying,
  "salary" numeric,
  "salary_currency" character varying DEFAULT 'USD'::character varying,
  "description" text,
  "responsibilities" text,
  "sort_order" integer NOT NULL DEFAULT 1,
  "created_at" timestamp without time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp without time zone NOT NULL DEFAULT now()
);


-- Table: exam_bookings
CREATE TABLE IF NOT EXISTS "exam_bookings" (
  "bookingId" uuid NOT NULL DEFAULT uuid_generate_v4(),
  "userId" uuid NOT NULL,
  "courseId" uuid NOT NULL,
  "examId" uuid NOT NULL,
  "timeslotId" uuid NOT NULL,
  "status" USER-DEFINED NOT NULL DEFAULT 'booked'::exam_bookings_status_enum,
  "bookingDate" timestamp without time zone NOT NULL DEFAULT now(),
  "bookingDetails" jsonb,
  "notes" text,
  "createdAt" timestamp without time zone NOT NULL DEFAULT now(),
  "updatedAt" timestamp without time zone NOT NULL DEFAULT now()
);


-- Table: exam_instances
CREATE TABLE IF NOT EXISTS "exam_instances" (
  "instanceId" uuid NOT NULL DEFAULT gen_random_uuid(),
  "examId" uuid NOT NULL,
  "userId" uuid NOT NULL,
  "attemptNumber" integer NOT NULL DEFAULT 1,
  "status" USER-DEFINED NOT NULL DEFAULT 'started'::exam_instances_status_enum,
  "startedAt" timestamp without time zone NOT NULL,
  "submittedAt" timestamp without time zone,
  "gradedAt" timestamp without time zone,
  "score" numeric,
  "percentage" numeric,
  "passed" boolean,
  "answers" jsonb,
  "grading" jsonb,
  "feedback" text,
  "timeSpent" integer,
  "isLate" boolean NOT NULL DEFAULT false,
  "createdAt" timestamp without time zone NOT NULL DEFAULT now(),
  "updatedAt" timestamp without time zone NOT NULL DEFAULT now(),
  "currentQuestionIndex" integer DEFAULT 1
);


-- Table: exam_questions
CREATE TABLE IF NOT EXISTS "exam_questions" (
  "questionId" uuid NOT NULL DEFAULT gen_random_uuid(),
  "examId" uuid NOT NULL,
  "order" integer NOT NULL DEFAULT 1,
  "points" integer NOT NULL DEFAULT 1,
  "questionLibraryId" uuid
);

-- Data for table: exam_questions
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('db99fcea-4657-4e7f-b1d2-5233430551e6', '7a96025e-59e4-42f3-924c-f6a4ce3783e4', 1, 1, 'db99fcea-4657-4e7f-b1d2-5233430551e6');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('16ad6a16-bf05-4064-81b5-8a2a0842a3f4', '7a96025e-59e4-42f3-924c-f6a4ce3783e4', 1, 1, '16ad6a16-bf05-4064-81b5-8a2a0842a3f4');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('7fabf2bc-c9e7-44d8-8c22-bf2daf2d7d4e', '22c07fa3-4a4b-4c8a-87cf-ef7fc172daeb', 1, 1, '7fabf2bc-c9e7-44d8-8c22-bf2daf2d7d4e');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('7e3ff567-8b50-458e-af11-38aa579b6944', '22c07fa3-4a4b-4c8a-87cf-ef7fc172daeb', 1, 1, '7e3ff567-8b50-458e-af11-38aa579b6944');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('3562cd61-8b0c-4bee-80b6-2748bb4f3142', '09279be9-7271-4bb9-9f21-c2d65e45fe0c', 1, 1, '3562cd61-8b0c-4bee-80b6-2748bb4f3142');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('da11001b-3858-47a9-84d8-06dd78211ebf', '532396fd-c5b2-40e8-accc-5dc0b8d9da42', 1, 1, 'da11001b-3858-47a9-84d8-06dd78211ebf');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('6144429f-6fd8-4404-a400-6b96f9997b3e', 'f408bc60-1593-4b33-9adc-08bd020e09fd', 1, 1, '6144429f-6fd8-4404-a400-6b96f9997b3e');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('fa5e34b3-4bee-45e5-b468-767090e96b39', 'b31f90f0-6517-4445-a9ed-8a66ef089c17', 1, 1, 'fa5e34b3-4bee-45e5-b468-767090e96b39');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('916795d2-d0f8-460a-928b-300ea28478d8', '65510395-700d-454e-8706-2ecc526d6b9e', 1, 1, '916795d2-d0f8-460a-928b-300ea28478d8');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('e1cd2921-f2db-4e20-81e3-4576fb3699c5', '96a9a527-8e54-4cfa-ba40-1dbf8648775e', 1, 1, 'e1cd2921-f2db-4e20-81e3-4576fb3699c5');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('5e5f49fe-bdfe-4b94-903f-1518b21a1099', '96a9a527-8e54-4cfa-ba40-1dbf8648775e', 1, 1, '5e5f49fe-bdfe-4b94-903f-1518b21a1099');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('c15a5d48-16ec-4496-8b2e-f016141d972e', 'c91c8736-eb3c-48b0-92a4-fca1f174e682', 1, 1, 'c15a5d48-16ec-4496-8b2e-f016141d972e');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('7ee14c0b-2d47-4753-9a9a-e7c0e38ad26c', 'c8d12216-a756-4b79-acd3-846fa6a51241', 1, 1, '7ee14c0b-2d47-4753-9a9a-e7c0e38ad26c');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('1c28e745-9a7b-42d1-95ce-d9a5a7dc768d', '885bcb1b-db5c-49b8-872e-1eb10065ea12', 1, 1, '1c28e745-9a7b-42d1-95ce-d9a5a7dc768d');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('badc5c45-1427-49c3-8096-f34b9586f501', '08bf2698-c7c7-4642-83bd-410ce6baebe9', 1, 1, 'badc5c45-1427-49c3-8096-f34b9586f501');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('777a3013-3578-49b7-919d-91bf52eadc76', 'ad02c7fd-f464-48cc-8aa4-740988a51ad1', 1, 1, '777a3013-3578-49b7-919d-91bf52eadc76');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('0bcf2c14-513e-4568-b2aa-437cb0054098', 'ad02c7fd-f464-48cc-8aa4-740988a51ad1', 1, 1, '781a0849-40c2-4e42-a018-7c966c50b7c0');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('584f3dba-a553-4aa4-a7a0-16ce87dc383d', 'ad02c7fd-f464-48cc-8aa4-740988a51ad1', 1, 1, '17578e68-9819-4d2d-9684-e6fc35ac1127');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('0fff9bb3-bfdb-428f-9b91-a13f39bb59a0', 'ad02c7fd-f464-48cc-8aa4-740988a51ad1', 1, 1, '7cd429c4-2a2b-4ef9-a50d-a195990ec15b');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('1539a553-29d1-4014-a8bd-6a83950ddf17', 'ad02c7fd-f464-48cc-8aa4-740988a51ad1', 1, 1, '03c37b5d-6173-4a4a-accd-374fee10b2c6');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('633b107e-8c20-4958-9ee7-745f8aee0a51', 'ad02c7fd-f464-48cc-8aa4-740988a51ad1', 1, 1, '88e2f8c4-08a1-4a57-8efe-1d75a20860f8');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('27ddf064-e5dc-460d-808c-efa143254683', 'ad02c7fd-f464-48cc-8aa4-740988a51ad1', 1, 1, 'e21a4390-0954-4b97-9ea8-f00a2fb6c473');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('2c129294-57a9-4513-aabb-d318997f11a2', 'ad02c7fd-f464-48cc-8aa4-740988a51ad1', 1, 1, '1063b6f9-8656-4695-a745-9046e1de87e5');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('1b5914a2-d48a-4e53-ae09-3fc2b8abaaf0', 'ad02c7fd-f464-48cc-8aa4-740988a51ad1', 1, 1, 'fe0d89d7-1879-4e5d-b6b4-d87c09c57a19');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('2235d8bc-fe62-45d3-a454-5d6d6c4ada06', 'ad02c7fd-f464-48cc-8aa4-740988a51ad1', 1, 1, '144da069-6f2c-4f78-b7ab-ceb5cbf9a73b');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('728dc768-d79b-4bb4-9208-57a9d7d5de4c', 'ad02c7fd-f464-48cc-8aa4-740988a51ad1', 1, 1, 'cb9a268f-7d49-4f89-b51c-d6930778bfa7');
INSERT INTO "exam_questions" ("questionId", "examId", "order", "points", "questionLibraryId") VALUES ('a17b12a5-9205-4d05-a4b1-bdd9700d1da1', 'ad02c7fd-f464-48cc-8aa4-740988a51ad1', 1, 1, '0e49a081-7183-426a-a74a-57707c5ae07c');


-- Table: exam_rubrics
CREATE TABLE IF NOT EXISTS "exam_rubrics" (
  "rubricId" uuid NOT NULL DEFAULT gen_random_uuid(),
  "examId" uuid NOT NULL,
  "title" character varying NOT NULL,
  "description" text,
  "criteria" jsonb NOT NULL,
  "instructions" text,
  "isActive" boolean NOT NULL DEFAULT true,
  "createdAt" timestamp without time zone NOT NULL DEFAULT now(),
  "updatedAt" timestamp without time zone NOT NULL DEFAULT now()
);


-- Table: exam_timeslots
CREATE TABLE IF NOT EXISTS "exam_timeslots" (
  "timeslotId" uuid NOT NULL DEFAULT gen_random_uuid(),
  "examId" uuid NOT NULL,
  "startTime" timestamp without time zone NOT NULL,
  "endTime" timestamp without time zone NOT NULL,
  "maxCapacity" integer NOT NULL DEFAULT 1,
  "currentBookings" integer NOT NULL DEFAULT 0,
  "status" USER-DEFINED NOT NULL DEFAULT 'available'::exam_timeslots_status_enum,
  "createdAt" timestamp without time zone NOT NULL DEFAULT now(),
  "updatedAt" timestamp without time zone NOT NULL DEFAULT now()
);


-- Table: exams
CREATE TABLE IF NOT EXISTS "exams" (
  "examId" uuid NOT NULL DEFAULT gen_random_uuid(),
  "title" character varying NOT NULL,
  "description" text,
  "examType" USER-DEFINED NOT NULL DEFAULT 'practicum'::exams_examtype_enum,
  "maxAttempts" integer NOT NULL DEFAULT 1,
  "courseId" uuid NOT NULL,
  "passingScore" numeric NOT NULL DEFAULT '70'::numeric,
  "duration" integer NOT NULL,
  "examDate" timestamp without time zone NOT NULL,
  "instructions" text,
  "status" USER-DEFINED NOT NULL DEFAULT 'draft'::exams_status_enum,
  "publishedAt" timestamp without time zone,
  "scheduledFor" timestamp without time zone,
  "isActive" boolean NOT NULL DEFAULT false,
  "instructorId" uuid NOT NULL,
  "createdAt" timestamp without time zone NOT NULL DEFAULT now(),
  "updatedAt" timestamp without time zone NOT NULL DEFAULT now(),
  "problem" jsonb,
  "rubric" jsonb,
  "exam_score" numeric,
  "examCategory" USER-DEFINED NOT NULL DEFAULT 'quiz'::exam_category_enum,
  "examScore" integer DEFAULT 100
);

-- Data for table: exams
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('5b0a5d0a-e610-46b0-880e-f29502c2cbf5', 'CS101 Final Exam', 'aaa', 'practicum', 1, '550e8400-e29b-41d4-a716-446655440000', '50.00', 1, Thu Jul 31 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'aa', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 14:38:26 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 14:38:26 GMT+0500 (Pakistan Standard Time), NULL, NULL, '100.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('2a1e2dc6-8fa9-4e51-b2f1-b28d38be5005', 'CS101 Final Exam1', '22222', 'practicum', 2, '550e8400-e29b-41d4-a716-446655440000', '2.00', 1, Wed Jul 09 2025 00:00:00 GMT+0500 (Pakistan Standard Time), '222', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 14:43:13 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 14:43:13 GMT+0500 (Pakistan Standard Time), NULL, NULL, '22.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('19a63faf-fb51-403b-9650-231998342e99', 'CS101 Final Exam2', '2222', 'practicum', 1, '550e8400-e29b-41d4-a716-446655440000', '50.00', 1, Thu Jul 31 2025 00:00:00 GMT+0500 (Pakistan Standard Time), '22', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 14:47:44 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 14:47:44 GMT+0500 (Pakistan Standard Time), NULL, NULL, '100.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('1e36c9da-2e69-4036-bfb8-3cb7a1a6870d', 'CS101 Final Exam3', '333', 'practicum', 1, '550e8400-e29b-41d4-a716-446655440000', '50.00', 1, Fri Jul 18 2025 00:00:00 GMT+0500 (Pakistan Standard Time), '33', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 15:01:57 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 15:01:57 GMT+0500 (Pakistan Standard Time), NULL, NULL, '100.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('67782222-6fa5-4194-b1bf-5965cab5e773', 'CS101 Final Exam5', '1111', 'practicum', 1, '550e8400-e29b-41d4-a716-446655440000', '11.00', 1, Sat Jul 05 2025 00:00:00 GMT+0500 (Pakistan Standard Time), '11', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 15:09:14 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 15:09:14 GMT+0500 (Pakistan Standard Time), NULL, NULL, '111.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('16aa681f-3f4c-4f0a-b069-ffd4db835d1a', 'Rerum tenetur id et ', 'Repudiandae dolores ', 'practicum', 19, '550e8400-e29b-41d4-a716-446655440000', '96.00', 30, Sat Jul 26 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'Aliqua Id nulla bla', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 15:12:21 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 15:12:21 GMT+0500 (Pakistan Standard Time), NULL, NULL, '29.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('aef8548e-6018-4210-92c0-1f1e57c5f33e', 'Sit omnis error sit', 'Et voluptatibus reru', 'practicum', 45, '550e8400-e29b-41d4-a716-446655440001', '20.00', 30, Sat Jul 26 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'Eligendi repellendus', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 15:14:04 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 15:14:04 GMT+0500 (Pakistan Standard Time), NULL, NULL, '82.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('8c0dccc8-a35e-435b-a1f7-58136501c91d', 'Tenetur ea sit volu', 'Commodi doloremque v', 'practicum', 12, '550e8400-e29b-41d4-a716-446655440000', '49.00', 30, Sat Jul 12 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'Eos harum quibusdam', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 15:16:09 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 15:16:09 GMT+0500 (Pakistan Standard Time), NULL, NULL, '18.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('9861fab3-3a2a-452d-9541-fed4153a35f6', 'Aut do perferendis e', 'Ut deserunt commodo ', 'practicum', 63, '550e8400-e29b-41d4-a716-446655440002', '97.00', 30, Sat Jul 19 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'Cupiditate odit sit ', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 15:22:17 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 15:22:17 GMT+0500 (Pakistan Standard Time), NULL, NULL, '68.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('22d38f06-f8ef-46d8-9edf-2d65018606f1', 'Quis officiis repreh', 'Aut sed quo itaque q', 'practicum', 19, '550e8400-e29b-41d4-a716-446655440001', '82.00', 30, Sat Jul 05 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'Adipisci voluptates ', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 15:27:13 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 15:27:13 GMT+0500 (Pakistan Standard Time), NULL, NULL, '23.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('ee9a6a9f-9951-4287-8cb7-fdbb36a62a22', 'Laborum autem non es', 'Proident irure cons', 'practicum', 31, '550e8400-e29b-41d4-a716-446655440000', '59.00', 30, Sat Jul 12 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'Alias est pariatur', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 15:28:50 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 15:31:37 GMT+0500 (Pakistan Standard Time), NULL, [object Object], '91.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('4cde9ecb-3e05-4897-8f0d-40dcb2ba90af', 'Vero omnis ullam har', 'Nulla duis cillum do', 'practicum', 78, '550e8400-e29b-41d4-a716-446655440000', '27.00', 30, Thu Jul 31 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'Tenetur consequatur', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 15:37:06 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 15:37:24 GMT+0500 (Pakistan Standard Time), NULL, [object Object], '29.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('3496ae44-dc6d-420f-b208-b0870af44ec2', 'Eligendi modi conseq', 'Obcaecati velit dign', 'practicum', 56, '550e8400-e29b-41d4-a716-446655440002', '100.00', 30, Thu Jul 31 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'Laborum voluptatum d', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 15:43:06 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 15:43:21 GMT+0500 (Pakistan Standard Time), NULL, [object Object], '74.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('fc5c6377-9a8b-47ac-a4f9-49a92c4c1399', 'Nemo tempora iusto s', 'Alias error consequa', 'practicum', 39, '550e8400-e29b-41d4-a716-446655440001', '63.00', 30, Sat Jul 19 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'Totam perferendis om', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 15:45:44 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 15:46:04 GMT+0500 (Pakistan Standard Time), NULL, [object Object], '97.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('6b32bd1e-cb57-4aff-af6b-2cb25b04f99b', 'Quisquam eaque vel v', 'Cupidatat eius disti', 'practicum', 5, '550e8400-e29b-41d4-a716-446655440002', '53.00', 30, Sat Aug 02 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'In proident sequi q', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 15:49:46 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 15:50:07 GMT+0500 (Pakistan Standard Time), NULL, [object Object], '28.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('3a6f3240-e28b-4b0f-97c2-6b7a1dc63c7c', 'Quae hic ut sunt lab', 'Odio fugiat maiores', 'practicum', 15, '550e8400-e29b-41d4-a716-446655440003', '63.00', 30, Sat Jul 12 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'Vero soluta a debiti', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 15:54:02 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 15:54:15 GMT+0500 (Pakistan Standard Time), NULL, [object Object], '34.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('72134b57-febd-4dd9-accf-9d2f8113bf59', 'Nesciunt officia eo', 'Neque voluptas delec', 'practicum', 64, '550e8400-e29b-41d4-a716-446655440001', '55.00', 30, Sat Jul 05 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'Cillum officia conse', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 16:03:37 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 16:03:57 GMT+0500 (Pakistan Standard Time), NULL, [object Object], '19.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('973b60a1-7eea-48cb-9b7f-d0031ac0b6e4', 'Adipisicing cupidita', 'Distinctio Dolores ', 'practicum', 81, '550e8400-e29b-41d4-a716-446655440003', '67.00', 1, Thu Jul 31 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'Saepe accusantium bl', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 16:44:34 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 16:44:51 GMT+0500 (Pakistan Standard Time), NULL, [object Object], '91.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('35e60ff8-a4ca-47cb-a63e-832b6ad6bedf', 'Asperiores sint tem', 'Deleniti vel autem n', 'practicum', 7, '550e8400-e29b-41d4-a716-446655440002', '83.00', 1, Fri Jul 04 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'Aut impedit libero ', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 16:50:04 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 16:50:15 GMT+0500 (Pakistan Standard Time), NULL, [object Object], '60.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('0549bf3e-0ab2-49ec-b68d-6298d79ad088', 'Et assumenda ea ex e', 'Id qui dolores id m', 'practicum', 81, '550e8400-e29b-41d4-a716-446655440000', '60.00', 120, Sat Jul 26 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'Esse dolorum deseru', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 17:01:31 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 17:01:44 GMT+0500 (Pakistan Standard Time), NULL, [object Object], '41.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('5fa781da-377c-408b-abe2-b7433facafeb', 'Numquam qui necessit', 'Voluptatem qui ea be', 'practicum', 20, '550e8400-e29b-41d4-a716-446655440003', '73.00', 120, Sat Jul 19 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'Pariatur Sint elig', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 17:03:20 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 17:03:30 GMT+0500 (Pakistan Standard Time), NULL, [object Object], '70.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('4b91f549-fae7-4601-932f-c009a335a9e0', 'Rerum saepe in vero ', 'Maxime doloremque la', 'practicum', 52, '550e8400-e29b-41d4-a716-446655440000', '35.00', 120, Fri Jul 25 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'Tempora necessitatib', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 17:08:12 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 17:08:22 GMT+0500 (Pakistan Standard Time), NULL, [object Object], '94.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('5c8f24fa-ca2e-4dab-89ed-d2d5991ce487', 'New Exam updated', 'Default description', 'practicum', 3, '550e8400-e29b-41d4-a716-446655440002', '50.00', 60, Mon Jul 28 2025 18:50:40 GMT+0500 (Pakistan Standard Time), 'Default instructions', 'published', Mon Jul 28 2025 20:22:16 GMT+0500 (Pakistan Standard Time), NULL, true, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 18:50:40 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 20:22:16 GMT+0500 (Pakistan Standard Time), [object Object], [object Object], '100.00', 'final', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('d8b7f828-20cb-4370-8a45-18a28d1e89d1', 'Aliqua Non neque ei', 'Dolore velit volupta', 'practicum', 70, '550e8400-e29b-41d4-a716-446655440001', '58.00', 120, Sat Jul 26 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'Quibusdam sit sunt ', 'published', Mon Jul 28 2025 17:54:57 GMT+0500 (Pakistan Standard Time), NULL, true, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 17:29:30 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 17:54:58 GMT+0500 (Pakistan Standard Time), [object Object], [object Object], '3.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('eed1e01b-8277-4129-8e88-316a3c753bc6', 'Proident recusandae', 'Cupidatat velit vol', 'proctored', 63, '550e8400-e29b-41d4-a716-446655440002', '93.00', 32, Mon Jul 28 2025 20:52:28 GMT+0500 (Pakistan Standard Time), 'Consequatur non a li', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 20:59:44 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 20:59:44 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('397c2c22-e4a8-4664-a8df-0685a0014686', 'Sed voluptate sit ma', 'Quasi placeat delen', 'practicum', 66, '550e8400-e29b-41d4-a716-446655440002', '10.00', 72, Thu Jul 31 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'Est commodo sit a p', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 18:00:16 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 18:03:36 GMT+0500 (Pakistan Standard Time), [object Object], [object Object], '19.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('a9812831-0b04-455f-869d-88aa1b6ed469', 'Rerum velit sit lab', 'Eaque duis modi mini', 'practicum', 35, '550e8400-e29b-41d4-a716-446655440002', '6.00', 68, Fri Aug 01 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'Aut nulla saepe pari', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 18:31:50 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 18:32:04 GMT+0500 (Pakistan Standard Time), [object Object], [object Object], '48.00', 'final', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('7609c4c5-958c-4e39-b1f4-657f74ef36af', 'Debitis et eligendi ', 'Voluptas mollit ea a', 'practicum', 49, '550e8400-e29b-41d4-a716-446655440002', '100.00', 76, Mon Jul 28 2025 21:17:13 GMT+0500 (Pakistan Standard Time), 'Recusandae Eaque al', 'published', Mon Jul 28 2025 21:17:57 GMT+0500 (Pakistan Standard Time), NULL, true, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 21:17:27 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 21:17:57 GMT+0500 (Pakistan Standard Time), [object Object], [object Object], '82.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('8ed42314-e85d-4097-b4d8-4b4274431a70', 'Ratione consequatur ', 'Animi expedita quia', 'proctored', 3, '550e8400-e29b-41d4-a716-446655440001', '33.00', 67, Mon Jul 28 2025 21:27:37 GMT+0500 (Pakistan Standard Time), 'Esse voluptatum et r', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Mon Jul 28 2025 21:28:19 GMT+0500 (Pakistan Standard Time), Mon Jul 28 2025 21:28:19 GMT+0500 (Pakistan Standard Time), NULL, NULL, '16.00', 'project', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('753cfc32-01ea-4af9-843d-362cb58d45d4', 'Non necessitatibus t', 'Elit nulla dolores ', 'proctored', 6, '550e8400-e29b-41d4-a716-446655440001', '20.00', 97, Tue Jul 29 2025 09:56:52 GMT+0500 (Pakistan Standard Time), 'Autem do dolores dol', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 09:57:04 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 09:57:04 GMT+0500 (Pakistan Standard Time), NULL, NULL, '78.00', 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('6aeaa98d-c450-4789-b352-d2fa9aa0d594', 'Esse optio quod eiu', 'Quas placeat praese', 'proctored', 33, '550e8400-e29b-41d4-a716-446655440000', '1.00', 29, Tue Jul 29 2025 10:11:14 GMT+0500 (Pakistan Standard Time), 'Corrupti aliquam po', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 10:11:21 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 10:11:21 GMT+0500 (Pakistan Standard Time), NULL, NULL, '48.00', 'midterm', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('6dde0e16-2179-48f8-a006-9b505e1fa185', 'Qui nulla non ipsum ', 'Rerum architecto eu ', 'proctored', 65, '550e8400-e29b-41d4-a716-446655440001', '99.00', 47, Tue Jul 29 2025 10:19:45 GMT+0500 (Pakistan Standard Time), 'Dolores est quo cul', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 10:19:51 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 10:19:51 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'midterm', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('7a96025e-59e4-42f3-924c-f6a4ce3783e4', 'Quis ipsum facilis r', 'Consectetur dolore q', 'proctored', 68, '550e8400-e29b-41d4-a716-446655440003', '62.00', 24, Tue Jul 29 2025 11:21:30 GMT+0500 (Pakistan Standard Time), 'Quam consequatur Oc', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 11:21:36 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 11:21:36 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('22c07fa3-4a4b-4c8a-87cf-ef7fc172daeb', 'Qui natus eius tempo', 'Ad culpa odit omnis ', 'proctored', 4, '550e8400-e29b-41d4-a716-446655440003', '48.00', 120, Tue Jul 29 2025 11:52:55 GMT+0500 (Pakistan Standard Time), 'Quis laboriosam eum', 'published', Tue Jul 29 2025 12:12:49 GMT+0500 (Pakistan Standard Time), NULL, true, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 11:53:06 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 12:12:49 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'midterm', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('3ba5cbe4-9b37-4a93-b0df-59ff12729fb8', 'Nostrud consequat N', 'Voluptatibus volupta', 'practicum', 21, '550e8400-e29b-41d4-a716-446655440001', '24.00', 79, Tue Jul 29 2025 12:13:19 GMT+0500 (Pakistan Standard Time), 'Aspernatur enim ut e', 'published', Tue Jul 29 2025 12:24:38 GMT+0500 (Pakistan Standard Time), NULL, true, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 12:13:27 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 12:24:38 GMT+0500 (Pakistan Standard Time), [object Object], [object Object], '6.00', 'practical', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('133481c0-f500-4b42-b86a-4971972170a3', 'Practice Assignment', 'Rerum saepe officia ', 'proctored', 79, '550e8400-e29b-41d4-a716-446655440001', '79.00', 100, Tue Jul 29 2025 12:44:04 GMT+0500 (Pakistan Standard Time), 'Adipisci totam aliqu', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 12:44:18 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 12:44:18 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'assignment', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('09279be9-7271-4bb9-9f21-c2d65e45fe0c', 'Proctored Exam', 'Totam maiores cum ut', 'proctored', 91, '550e8400-e29b-41d4-a716-446655440003', '45.00', 17, Tue Jul 29 2025 12:49:53 GMT+0500 (Pakistan Standard Time), 'Ex temporibus iure q', 'published', Tue Jul 29 2025 12:50:33 GMT+0500 (Pakistan Standard Time), NULL, true, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 12:50:02 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 12:50:33 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'project', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('4c57f6f7-ad99-409b-913d-20649be3b768', 'Ut ut qui voluptate ', 'Deleniti do minim ad', 'proctored', 80, '550e8400-e29b-41d4-a716-446655440002', '23.00', 85, Tue Jul 29 2025 13:54:01 GMT+0500 (Pakistan Standard Time), 'Sint vel doloribus p', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 13:54:04 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 13:54:04 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'homework', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('532396fd-c5b2-40e8-accc-5dc0b8d9da42', 'Practice Assignment 1', 'Voluptas autem at vo', 'proctored', 9, '550e8400-e29b-41d4-a716-446655440002', '79.00', 100, Tue Jul 29 2025 12:51:42 GMT+0500 (Pakistan Standard Time), 'Blanditiis aut tenet', 'published', Tue Jul 29 2025 12:55:10 GMT+0500 (Pakistan Standard Time), NULL, true, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 12:51:54 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 12:55:10 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'project', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('2e1ff1d4-62ef-4802-a185-1f0739fece96', 'Practice Assignment 2', 'Laboriosam vitae iu', 'proctored', 19, '550e8400-e29b-41d4-a716-446655440001', '85.00', 35, Tue Jul 29 2025 12:55:27 GMT+0500 (Pakistan Standard Time), 'Ut dicta dolor nostr', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 12:55:37 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 12:55:37 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'assignment', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('3abbaf21-c1e2-4e47-95ec-61bb6bf354f9', 'Quidem in adipisci a', 'Vel voluptates iusto', 'proctored', 76, '550e8400-e29b-41d4-a716-446655440003', '4.00', 56, Tue Jul 29 2025 13:00:54 GMT+0500 (Pakistan Standard Time), 'Ipsum labore rerum v', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 13:01:03 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 13:01:03 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'final', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('ad73a1c5-931f-4631-bab7-db61bba8c970', 'Quod doloremque nemo', 'Dolor perspiciatis ', 'proctored', 75, '550e8400-e29b-41d4-a716-446655440001', '87.00', 33, Tue Jul 29 2025 13:02:10 GMT+0500 (Pakistan Standard Time), 'Vero explicabo Labo', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 13:02:15 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 13:02:15 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'assignment', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('f408bc60-1593-4b33-9adc-08bd020e09fd', 'Laborum aute possimu', 'Alias non ut volupta', 'proctored', 3, '550e8400-e29b-41d4-a716-446655440003', '10.00', 21, Tue Jul 29 2025 13:02:32 GMT+0500 (Pakistan Standard Time), 'Lorem consequuntur a', 'published', Tue Jul 29 2025 13:05:25 GMT+0500 (Pakistan Standard Time), NULL, true, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 13:02:37 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 13:05:25 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'assignment', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('a8bb53dd-1584-48b1-9178-1212d87e6b9d', 'Practice Assignment 4', 'Corrupti tempore d', 'proctored', 40, '550e8400-e29b-41d4-a716-446655440002', '88.00', 88, Tue Jul 29 2025 13:05:30 GMT+0500 (Pakistan Standard Time), 'Sed consectetur culp', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 13:05:42 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 13:05:42 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'final', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('3e6b3b3c-4bba-4f87-9914-e01cdf41491c', 'Maxime quibusdam sin', 'Tempore quidem exce', 'proctored', 28, '550e8400-e29b-41d4-a716-446655440003', '45.00', 27, Tue Jul 29 2025 13:09:47 GMT+0500 (Pakistan Standard Time), 'Sunt consequatur Re', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 13:09:50 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 13:09:50 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'practical', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('221b710c-f334-4707-a15f-9bfc105db01d', 'Nam obcaecati id in ', 'Velit illum quo li', 'proctored', 60, '550e8400-e29b-41d4-a716-446655440003', '70.00', 86, Tue Jul 29 2025 13:10:37 GMT+0500 (Pakistan Standard Time), 'Voluptatem Ad sed a', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 13:10:39 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 13:10:39 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'final', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('c6d4d5ce-49a5-4fb4-9104-ce168b29ebc6', 'Temporibus libero se', 'Vero soluta recusand', 'proctored', 20, '550e8400-e29b-41d4-a716-446655440000', '5.00', 90, Tue Jul 29 2025 13:12:22 GMT+0500 (Pakistan Standard Time), 'Soluta ex dolor face', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 13:12:25 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 13:12:25 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'assignment', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('d8837d91-8c21-4140-a5ba-3659387f8772', 'Suscipit facere quis', 'Nobis tenetur accusa', 'proctored', 33, '550e8400-e29b-41d4-a716-446655440001', '57.00', 58, Tue Jul 29 2025 13:12:36 GMT+0500 (Pakistan Standard Time), 'Totam enim eligendi ', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 13:12:38 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 13:12:38 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'midterm', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('391cf7ca-ee28-4902-b5df-19b58f58a015', 'Velit soluta nihil l', 'Dolores eius minus e', 'proctored', 13, '550e8400-e29b-41d4-a716-446655440003', '41.00', 56, Tue Jul 29 2025 13:22:18 GMT+0500 (Pakistan Standard Time), 'Minima sint maiores ', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 13:22:26 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 13:22:26 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'assignment', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('a75cf877-6014-41c7-baac-57861d6802d1', 'Non laudantium labo', 'Porro anim omnis lab', 'proctored', 61, '550e8400-e29b-41d4-a716-446655440001', '3.00', 77, Tue Jul 29 2025 13:27:43 GMT+0500 (Pakistan Standard Time), 'Alias quidem occaeca', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 13:27:46 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 13:27:46 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'midterm', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('8b1342dc-db12-4f2d-9125-34d53327e2b4', 'A voluptate aliquam ', 'In qui optio tenetu', 'proctored', 82, '550e8400-e29b-41d4-a716-446655440003', '70.00', 59, Tue Jul 29 2025 13:27:53 GMT+0500 (Pakistan Standard Time), 'Dolore corporis cons', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 13:27:59 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 13:27:59 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'homework', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('dad0018e-f43c-4e25-9b19-23845d18cb47', 'Quia atque et tempor', 'Modi minim et dolore', 'proctored', 34, '550e8400-e29b-41d4-a716-446655440003', '86.00', 41, Tue Jul 29 2025 13:31:31 GMT+0500 (Pakistan Standard Time), 'Nihil voluptate impe', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 13:31:34 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 13:31:34 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'quiz', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('b31f90f0-6517-4445-a9ed-8a66ef089c17', 'Aut qui enim nisi es', 'Quae iure nihil dict', 'proctored', 22, '550e8400-e29b-41d4-a716-446655440000', '65.00', 23, Tue Jul 29 2025 13:37:08 GMT+0500 (Pakistan Standard Time), 'Quos aute omnis quas', 'published', Tue Jul 29 2025 13:37:43 GMT+0500 (Pakistan Standard Time), NULL, true, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 13:37:11 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 13:37:43 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'project', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('0d06e20f-10b0-4ef5-811d-4147cef62456', 'Practice Assignment 6', 'Minima eos est sequi', 'proctored', 41, '550e8400-e29b-41d4-a716-446655440000', '3.00', 62, Tue Jul 29 2025 13:37:50 GMT+0500 (Pakistan Standard Time), 'Est rerum in accusa', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 13:38:04 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 13:38:04 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'practical', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('35073b7a-b622-4855-af3d-803e64484ffd', 'Rerum incididunt eiu', 'Aut dicta amet veni', 'proctored', 11, '550e8400-e29b-41d4-a716-446655440002', '92.00', 17, Tue Jul 29 2025 13:41:42 GMT+0500 (Pakistan Standard Time), 'Voluptatem dolor id ', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 13:41:45 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 13:41:45 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'final', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('da4a738d-3b42-4b9f-9122-0c63189e2f80', 'Quo dolor ipsa labo', 'Velit eos est amet', 'proctored', 26, '550e8400-e29b-41d4-a716-446655440002', '61.00', 3, Tue Jul 29 2025 13:47:04 GMT+0500 (Pakistan Standard Time), 'Ab modi commodi in o', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 13:47:10 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 13:47:10 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'homework', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('8e8f7ea8-5f72-4dfd-891d-c7b2044f6780', 'Labore veniam minus', 'Deleniti cillum cons', 'proctored', 81, '550e8400-e29b-41d4-a716-446655440000', '58.00', 3, Tue Jul 29 2025 13:47:18 GMT+0500 (Pakistan Standard Time), 'Nisi vel laudantium', 'draft', NULL, NULL, false, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 13:47:21 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 13:47:21 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'final', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('65510395-700d-454e-8706-2ecc526d6b9e', 'Proctored Exam sohaib', 'Ipsum voluptatibus ', 'proctored', 59, '550e8400-e29b-41d4-a716-446655440002', '67.00', 51, Tue Jul 29 2025 14:04:50 GMT+0500 (Pakistan Standard Time), 'Et reiciendis tempor', 'published', Tue Jul 29 2025 14:06:27 GMT+0500 (Pakistan Standard Time), NULL, true, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 14:05:02 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 14:06:27 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'project', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('c91c8736-eb3c-48b0-92a4-fca1f174e682', 'Quo porro modi simil', 'Dicta facere ipsa s', 'proctored', 1, '550e8400-e29b-41d4-a716-446655440003', '41.00', 88, Tue Jul 29 2025 14:10:21 GMT+0500 (Pakistan Standard Time), 'Anim molestiae quia ', 'published', Tue Jul 29 2025 14:10:51 GMT+0500 (Pakistan Standard Time), NULL, true, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 14:10:26 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 14:10:51 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'project', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('96a9a527-8e54-4cfa-ba40-1dbf8648775e', 'Practice Assignment sohaib', 'Aut laboris ex fugit', 'proctored', 99, '550e8400-e29b-41d4-a716-446655440003', '55.00', 90, Tue Jul 29 2025 14:06:32 GMT+0500 (Pakistan Standard Time), 'Voluptate debitis mo', 'published', Tue Jul 29 2025 14:11:40 GMT+0500 (Pakistan Standard Time), NULL, true, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 14:06:41 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 14:11:40 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'midterm', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('94e124f5-0ced-4c6a-9865-fb9fd92b2b47', 'Practicum exam 1st', 'Minus doloribus atqu', 'practicum', 83, '550e8400-e29b-41d4-a716-446655440000', '39.00', 31, Tue Jul 29 2025 15:33:58 GMT+0500 (Pakistan Standard Time), 'Fugiat praesentium t', 'published', Tue Jul 29 2025 15:34:36 GMT+0500 (Pakistan Standard Time), NULL, true, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 15:34:17 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 15:34:36 GMT+0500 (Pakistan Standard Time), [object Object], [object Object], '69.00', 'project', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('4b239b74-31a0-4342-860d-75fa9f9d9165', 'Practice Assignment sohaib1', 'Enim reiciendis labo', 'practicum', 74, '550e8400-e29b-41d4-a716-446655440000', '53.00', 51, Tue Jul 29 2025 16:03:51 GMT+0500 (Pakistan Standard Time), 'Qui consequatur exc', 'published', Tue Jul 29 2025 16:04:13 GMT+0500 (Pakistan Standard Time), NULL, true, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 16:04:04 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 16:04:13 GMT+0500 (Pakistan Standard Time), [object Object], [object Object], '41.00', 'final', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('9c917d29-9bae-402c-825e-3854cbb59167', 'Practicum exam 2nd', 'Rem eligendi laudant', 'practicum', 25, '550e8400-e29b-41d4-a716-446655440000', '70.00', 130, Tue Jul 29 2025 18:13:36 GMT+0500 (Pakistan Standard Time), 'Omnis illo aspernatu', 'published', Tue Jul 29 2025 18:14:03 GMT+0500 (Pakistan Standard Time), NULL, true, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 18:13:58 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 18:14:03 GMT+0500 (Pakistan Standard Time), [object Object], [object Object], '13.00', 'homework', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('c8d12216-a756-4b79-acd3-846fa6a51241', 'Proctored Exam 2nd', 'Libero corporis comm', 'proctored', 49, '550e8400-e29b-41d4-a716-446655440001', '66.00', 56, Tue Jul 29 2025 18:14:16 GMT+0500 (Pakistan Standard Time), 'Corrupti et aliqua', 'published', Tue Jul 29 2025 18:14:50 GMT+0500 (Pakistan Standard Time), NULL, true, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 18:14:31 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 18:14:50 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'midterm', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('08bf2698-c7c7-4642-83bd-410ce6baebe9', 'python data ', 'python', 'proctored', 3, '550e8400-e29b-41d4-a716-446655440000', '50.00', 60, Thu Aug 21 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'calc is not alowed', 'published', Mon Aug 11 2025 17:45:38 GMT+0500 (Pakistan Standard Time), NULL, true, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 19:47:19 GMT+0500 (Pakistan Standard Time), Mon Aug 11 2025 17:45:38 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'final', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('885bcb1b-db5c-49b8-872e-1eb10065ea12', 'tech', 'Ullam eaque hic mini', 'proctored', 1, '550e8400-e29b-41d4-a716-446655440001', '50.00', 60, Tue Jul 29 2025 18:59:27 GMT+0500 (Pakistan Standard Time), 'Et repudiandae alias', 'published', Tue Jul 29 2025 19:02:53 GMT+0500 (Pakistan Standard Time), NULL, true, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 19:00:39 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 19:03:28 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'final', 100);
INSERT INTO "exams" ("examId", "title", "description", "examType", "maxAttempts", "courseId", "passingScore", "duration", "examDate", "instructions", "status", "publishedAt", "scheduledFor", "isActive", "instructorId", "createdAt", "updatedAt", "problem", "rubric", "exam_score", "examCategory", "examScore") VALUES ('ad02c7fd-f464-48cc-8aa4-740988a51ad1', 'python data  (Copy)', 'python', 'proctored', 3, '550e8400-e29b-41d4-a716-446655440000', '50.00', 60, Tue Aug 19 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 'calc is not alowed', 'published', Mon Aug 11 2025 17:46:01 GMT+0500 (Pakistan Standard Time), NULL, true, 'c2da153e-95e0-4232-be8c-ef3114822f8f', Tue Jul 29 2025 19:51:04 GMT+0500 (Pakistan Standard Time), Mon Aug 11 2025 17:46:01 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 'final', 100);


-- Table: folder
CREATE TABLE IF NOT EXISTS "folder" (
  "folder_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "name" character varying NOT NULL,
  "description" text,
  "created_by" uuid,
  "is_favorites" boolean DEFAULT false,
  "is_admin_created" boolean DEFAULT false,
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);


-- Table: folder_content
CREATE TABLE IF NOT EXISTS "folder_content" (
  "folder_content_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "folder_id" uuid,
  "entity_type" character varying NOT NULL,
  "entity_id" uuid NOT NULL,
  "added_at" timestamp without time zone DEFAULT now()
);


-- Table: id_mappings
CREATE TABLE IF NOT EXISTS "id_mappings" (
  "id" integer NOT NULL DEFAULT nextval('id_mappings_id_seq'::regclass),
  "external_id" character varying NOT NULL,
  "internal_id" uuid NOT NULL,
  "email" character varying NOT NULL,
  "created_at" timestamp without time zone NOT NULL DEFAULT now(),
  "last_used" timestamp without time zone NOT NULL DEFAULT now()
);


-- Table: learning_goals
CREATE TABLE IF NOT EXISTS "learning_goals" (
  "id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL,
  "title" character varying NOT NULL,
  "description" text,
  "progress_percentage" integer NOT NULL DEFAULT 0,
  "is_completed" boolean NOT NULL DEFAULT false,
  "target_date" date,
  "sort_order" integer NOT NULL DEFAULT 1,
  "created_at" timestamp without time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp without time zone NOT NULL DEFAULT now()
);


-- Table: lms_user
CREATE TABLE IF NOT EXISTS "lms_user" (
  "user_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "first_name" character varying,
  "last_name" character varying,
  "image_url" text,
  "username" character varying NOT NULL,
  "password" character varying,
  "email" character varying NOT NULL,
  "custom_fields" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "config" jsonb NOT NULL DEFAULT '{}'::jsonb,
  "auth0_user_id" character varying,
  "subscription_ids" ARRAY DEFAULT '{}'::text[],
  "stripe_sub_id" text,
  "stripe_sub_expiration_date" timestamp without time zone,
  "stripe_customer_id" text,
  "subscription_product_names" ARRAY NOT NULL DEFAULT '{}'::text[],
  "subscription_last_webhook_timestamp" bigint,
  "date_created" timestamp without time zone NOT NULL DEFAULT now(),
  "last_active" timestamp without time zone,
  "phone_number" character varying,
  "department" character varying,
  "join_date" timestamp without time zone,
  "status" integer NOT NULL DEFAULT 1
);

-- Data for table: lms_user
INSERT INTO "lms_user" ("user_id", "first_name", "last_name", "image_url", "username", "password", "email", "custom_fields", "config", "auth0_user_id", "subscription_ids", "stripe_sub_id", "stripe_sub_expiration_date", "stripe_customer_id", "subscription_product_names", "subscription_last_webhook_timestamp", "date_created", "last_active", "phone_number", "department", "join_date", "status") VALUES ('123e4567-e89b-12d3-a456-426614175003', 'Student', 'Free', 'https://lms-profile-images.nyc3.cdn.digitaloceanspaces.com/student-basic.jpg', 'student_free', 'password123', 'student.free@nebulaacademy.com', [object Object], [object Object], NULL, 123e4567-e89b-12d3-a456-426614174100, NULL, Wed Dec 31 2025 23:59:59 GMT+0500 (Pakistan Standard Time), NULL, Free, NULL, Thu Jan 02 2025 12:00:00 GMT+0500 (Pakistan Standard Time), Thu Jan 02 2025 12:00:00 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 1);
INSERT INTO "lms_user" ("user_id", "first_name", "last_name", "image_url", "username", "password", "email", "custom_fields", "config", "auth0_user_id", "subscription_ids", "stripe_sub_id", "stripe_sub_expiration_date", "stripe_customer_id", "subscription_product_names", "subscription_last_webhook_timestamp", "date_created", "last_active", "phone_number", "department", "join_date", "status") VALUES ('123e4567-e89b-12d3-a456-426614175004', 'Alice', 'Smith', 'https://lms-profile-images.nyc3.digitaloceanspaces.com/cm9wxigx50000msu04yzpekby-sample-profile-pic.jpg', 'student_core', 'password123', 'student.core@nebulaacademy.com', [object Object], [object Object], NULL, 123e4567-e89b-12d3-a456-426614174101, NULL, Wed Dec 31 2025 23:59:59 GMT+0500 (Pakistan Standard Time), NULL, Core, NULL, Thu Jan 02 2025 12:00:00 GMT+0500 (Pakistan Standard Time), Thu Jan 02 2025 12:00:00 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 1);
INSERT INTO "lms_user" ("user_id", "first_name", "last_name", "image_url", "username", "password", "email", "custom_fields", "config", "auth0_user_id", "subscription_ids", "stripe_sub_id", "stripe_sub_expiration_date", "stripe_customer_id", "subscription_product_names", "subscription_last_webhook_timestamp", "date_created", "last_active", "phone_number", "department", "join_date", "status") VALUES ('123e4567-e89b-12d3-a456-426614175005', 'Student', 'Elevate', 'https://lms-profile-images.nyc3.cdn.digitaloceanspaces.com/student-elevate.jpg', 'student_elevate', 'password123', 'student.elevate@nebulaacademy.com', [object Object], [object Object], NULL, 123e4567-e89b-12d3-a456-426614174102, NULL, Wed Dec 31 2025 23:59:59 GMT+0500 (Pakistan Standard Time), NULL, Elevate, NULL, Thu Jan 02 2025 12:00:00 GMT+0500 (Pakistan Standard Time), Thu Jan 02 2025 12:00:00 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 1);
INSERT INTO "lms_user" ("user_id", "first_name", "last_name", "image_url", "username", "password", "email", "custom_fields", "config", "auth0_user_id", "subscription_ids", "stripe_sub_id", "stripe_sub_expiration_date", "stripe_customer_id", "subscription_product_names", "subscription_last_webhook_timestamp", "date_created", "last_active", "phone_number", "department", "join_date", "status") VALUES ('123e4567-e89b-12d3-a456-426614175006', 'Student', 'Advance', 'https://lms-profile-images.nyc3.cdn.digitaloceanspaces.com/student-advance.jpg', 'student_advance', 'password123', 'student.advance@nebulaacademy.com', [object Object], [object Object], NULL, 123e4567-e89b-12d3-a456-426614174103, NULL, Wed Dec 31 2025 23:59:59 GMT+0500 (Pakistan Standard Time), NULL, Advance, NULL, Thu Jan 02 2025 12:00:00 GMT+0500 (Pakistan Standard Time), Thu Jan 02 2025 12:00:00 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 1);
INSERT INTO "lms_user" ("user_id", "first_name", "last_name", "image_url", "username", "password", "email", "custom_fields", "config", "auth0_user_id", "subscription_ids", "stripe_sub_id", "stripe_sub_expiration_date", "stripe_customer_id", "subscription_product_names", "subscription_last_webhook_timestamp", "date_created", "last_active", "phone_number", "department", "join_date", "status") VALUES ('123e4567-e89b-12d3-a456-426614175007', 'Student', 'Summit', 'https://lms-profile-images.nyc3.cdn.digitaloceanspaces.com/student-summit.jpg', 'student_summit', 'password123', 'student.summit@nebulaacademy.com', [object Object], [object Object], NULL, 123e4567-e89b-12d3-a456-426614174104, NULL, Wed Dec 31 2025 23:59:59 GMT+0500 (Pakistan Standard Time), NULL, Summit, NULL, Thu Jan 02 2025 12:00:00 GMT+0500 (Pakistan Standard Time), Thu Jan 02 2025 12:00:00 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 1);
INSERT INTO "lms_user" ("user_id", "first_name", "last_name", "image_url", "username", "password", "email", "custom_fields", "config", "auth0_user_id", "subscription_ids", "stripe_sub_id", "stripe_sub_expiration_date", "stripe_customer_id", "subscription_product_names", "subscription_last_webhook_timestamp", "date_created", "last_active", "phone_number", "department", "join_date", "status") VALUES ('123e4567-e89b-12d3-a456-426614175001', 'Demo', 'Instructor', 'https://lms-profile-images.nyc3.cdn.digitaloceanspaces.com/demo-instructor.jpg', 'demo_instructor', 'password123', 'demo.instructor@nebulaacademy.com', [object Object], [object Object], NULL, NULL, NULL, NULL, NULL, Free, NULL, Thu Jan 02 2025 12:00:00 GMT+0500 (Pakistan Standard Time), Thu Jan 02 2025 12:00:00 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 1);
INSERT INTO "lms_user" ("user_id", "first_name", "last_name", "image_url", "username", "password", "email", "custom_fields", "config", "auth0_user_id", "subscription_ids", "stripe_sub_id", "stripe_sub_expiration_date", "stripe_customer_id", "subscription_product_names", "subscription_last_webhook_timestamp", "date_created", "last_active", "phone_number", "department", "join_date", "status") VALUES ('123e4567-e89b-12d3-a456-426614175002', 'John', 'Williams', 'https://lms-profile-images.nyc3.digitaloceanspaces.com/cm9wxvx490001msu04bgu8v0j-profile-picture-male.jpg', 'demo_admin', 'password123', 'demo.admin@nebulaacademy.com', [object Object], [object Object], NULL, NULL, NULL, NULL, NULL, Free, NULL, Thu Jan 02 2025 12:00:00 GMT+0500 (Pakistan Standard Time), Thu Jan 02 2025 12:00:00 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, 1);
INSERT INTO "lms_user" ("user_id", "first_name", "last_name", "image_url", "username", "password", "email", "custom_fields", "config", "auth0_user_id", "subscription_ids", "stripe_sub_id", "stripe_sub_expiration_date", "stripe_customer_id", "subscription_product_names", "subscription_last_webhook_timestamp", "date_created", "last_active", "phone_number", "department", "join_date", "status") VALUES ('29735cc4-20a6-41b8-81f8-493d347a809c', 'Sohaib', 'Ibrahim1', NULL, 'sohaib_ibrahim', '$2b$10$S4i6.b365OpiwMkUcjgEs.jdpNC1QjAaIQBwU0X0WMeobEo56txxS', 'suhaibzaidi@gmail.com', [object Object], [object Object], NULL, , NULL, NULL, NULL, free, NULL, Wed Jul 23 2025 14:55:55 GMT+0500 (Pakistan Standard Time), NULL, '03320323482', 'Computer Science', Fri Jul 25 2025 05:00:00 GMT+0500 (Pakistan Standard Time), 1);
INSERT INTO "lms_user" ("user_id", "first_name", "last_name", "image_url", "username", "password", "email", "custom_fields", "config", "auth0_user_id", "subscription_ids", "stripe_sub_id", "stripe_sub_expiration_date", "stripe_customer_id", "subscription_product_names", "subscription_last_webhook_timestamp", "date_created", "last_active", "phone_number", "department", "join_date", "status") VALUES ('ad25d8e1-274d-4dfa-8fdb-2f28a985749f', 'Super', 'Admin', NULL, 'superadmin', '$2a$12$vumj00qCKfL2nCFZhZW9qevTg2ATzulzlE2CQoT7ICIO57xo/EE9m', 'superadmin@nebula.com', [object Object], [object Object], NULL, 123e4567-e89b-12d3-a456-426614174100, NULL, NULL, NULL, Free, NULL, Tue Jul 15 2025 18:50:48 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, NULL, 1);
INSERT INTO "lms_user" ("user_id", "first_name", "last_name", "image_url", "username", "password", "email", "custom_fields", "config", "auth0_user_id", "subscription_ids", "stripe_sub_id", "stripe_sub_expiration_date", "stripe_customer_id", "subscription_product_names", "subscription_last_webhook_timestamp", "date_created", "last_active", "phone_number", "department", "join_date", "status") VALUES ('c2da153e-95e0-4232-be8c-ef3114822f8f', 'Syed Sohaib', 'Ibrahim', 'https://example.com/profile.png', 'sohaib1234', '$2b$10$EhfnPLFJuKFdkricqqYh9uOIfAKfYk.GT4A6J9zA4nBvuL4wmcy6i', 'sohaib1@example.com', [object Object], [object Object], '', sub_123,sub_456, 'stripe_sub_abc123', NULL, 'cust_456', Pro Plan,Addon Feature, '1723458763', Thu Jul 17 2025 20:38:50 GMT+0500 (Pakistan Standard Time), NULL, NULL, NULL, NULL, 1);
INSERT INTO "lms_user" ("user_id", "first_name", "last_name", "image_url", "username", "password", "email", "custom_fields", "config", "auth0_user_id", "subscription_ids", "stripe_sub_id", "stripe_sub_expiration_date", "stripe_customer_id", "subscription_product_names", "subscription_last_webhook_timestamp", "date_created", "last_active", "phone_number", "department", "join_date", "status") VALUES ('ebfc51c1-c4dc-4c4d-b32a-0e78742b26b3', 'Sohaib', 'Zaidi', NULL, 'sohaib_zaidi', '$2b$10$tMfBMuFnKrTe1A2Jj3JdkuopZG2slbJhOk3aZQ.QbZAUtro5X27q2', 'sohaib.ibrahim+1@shispare.com', [object Object], [object Object], NULL, , NULL, NULL, NULL, premium, NULL, Wed Jul 23 2025 14:05:43 GMT+0500 (Pakistan Standard Time), NULL, '+1234567890', 'Marketing', Mon Jan 15 2024 05:00:00 GMT+0500 (Pakistan Standard Time), 1);
INSERT INTO "lms_user" ("user_id", "first_name", "last_name", "image_url", "username", "password", "email", "custom_fields", "config", "auth0_user_id", "subscription_ids", "stripe_sub_id", "stripe_sub_expiration_date", "stripe_customer_id", "subscription_product_names", "subscription_last_webhook_timestamp", "date_created", "last_active", "phone_number", "department", "join_date", "status") VALUES ('cca3ca61-6484-4827-b685-ed8bd3fbfffa', 'Sohaib', 'Zaidi', NULL, 'sohaib_zaidi1', '$2b$10$uAow7zojoP/ww0rkPXqZDuCNrZY01zkXeT0P9/AVz/wVgTtHfONH6', 'sohaib.ibrahim+2@shispare.com', [object Object], [object Object], NULL, , NULL, NULL, NULL, premium, NULL, Wed Jul 23 2025 14:07:42 GMT+0500 (Pakistan Standard Time), NULL, '+1234567890', 'Marketing', Mon Jan 15 2024 05:00:00 GMT+0500 (Pakistan Standard Time), 1);
INSERT INTO "lms_user" ("user_id", "first_name", "last_name", "image_url", "username", "password", "email", "custom_fields", "config", "auth0_user_id", "subscription_ids", "stripe_sub_id", "stripe_sub_expiration_date", "stripe_customer_id", "subscription_product_names", "subscription_last_webhook_timestamp", "date_created", "last_active", "phone_number", "department", "join_date", "status") VALUES ('c65efe60-0351-4497-91c2-32a8cfc1e957', 'Sohaib', 'Zaidi', NULL, 'sohaib_zaidi3', '$2b$10$xhG6jDXghe7z8LpDypBKg.dDLhNIahAOu4azVje7iDYfsAp9hxZJO', 'sohaib.ibrahim@shispare.com', [object Object], [object Object], NULL, , NULL, NULL, NULL, premium, NULL, Wed Jul 23 2025 14:38:51 GMT+0500 (Pakistan Standard Time), NULL, '+1234567890', 'Marketing', Mon Jan 15 2024 05:00:00 GMT+0500 (Pakistan Standard Time), 1);
INSERT INTO "lms_user" ("user_id", "first_name", "last_name", "image_url", "username", "password", "email", "custom_fields", "config", "auth0_user_id", "subscription_ids", "stripe_sub_id", "stripe_sub_expiration_date", "stripe_customer_id", "subscription_product_names", "subscription_last_webhook_timestamp", "date_created", "last_active", "phone_number", "department", "join_date", "status") VALUES ('17a6f06d-9909-4249-978c-40f18d7edf09', 'Sohaib', '', NULL, 'sohaib_1', '$2b$10$G/QCRU//990VopD.UHL1UO6xBfB1QNWj4BsbmwU/aumcE0/N4I.tq', 'sohiab.ibrahim+5@shispare.com', [object Object], [object Object], NULL, , NULL, NULL, NULL, core, NULL, Wed Jul 23 2025 19:33:23 GMT+0500 (Pakistan Standard Time), NULL, '03049958886', 'Computer Science', Sun Jul 27 2025 05:00:00 GMT+0500 (Pakistan Standard Time), 1);
INSERT INTO "lms_user" ("user_id", "first_name", "last_name", "image_url", "username", "password", "email", "custom_fields", "config", "auth0_user_id", "subscription_ids", "stripe_sub_id", "stripe_sub_expiration_date", "stripe_customer_id", "subscription_product_names", "subscription_last_webhook_timestamp", "date_created", "last_active", "phone_number", "department", "join_date", "status") VALUES ('1731b249-e459-4c0e-a118-33b51fce5d04', 'Sohaib', 'Ibrahim', 'https://example.com/profile.png', 'sohaib123', '$2b$10$fa1iCAB0MIAKLnv9DELRIeU9J4fpuHJwu4oxNDmjtiimLXCqUENsK', 'sohaib@example.com', [object Object], [object Object], 'auth0|abc123', sub_123,sub_456, 'stripe_sub_abc123', NULL, 'cust_456', Pro Plan,Addon Feature, '1723458763', Thu Jul 17 2025 18:17:52 GMT+0500 (Pakistan Standard Time), NULL, '03049958886', 'Marketing', Sat Jul 26 2025 05:00:00 GMT+0500 (Pakistan Standard Time), 1);
INSERT INTO "lms_user" ("user_id", "first_name", "last_name", "image_url", "username", "password", "email", "custom_fields", "config", "auth0_user_id", "subscription_ids", "stripe_sub_id", "stripe_sub_expiration_date", "stripe_customer_id", "subscription_product_names", "subscription_last_webhook_timestamp", "date_created", "last_active", "phone_number", "department", "join_date", "status") VALUES ('30564fd1-7ba3-4f44-8436-b94807537d86', 'Instructor', '1', NULL, 'instructor_1', '$2b$10$vyf4W0uf8UgJO6mRq9LxLeQgV138s5b7FPKvO/Tm18ouZ3OcBRQ8G', 'Instructor1@nebula.com', [object Object], [object Object], NULL, , NULL, NULL, NULL, free, NULL, Tue Jul 29 2025 14:30:54 GMT+0500 (Pakistan Standard Time), NULL, '121234564564', 'Computer Science', Wed Jul 30 2025 05:00:00 GMT+0500 (Pakistan Standard Time), 1);
INSERT INTO "lms_user" ("user_id", "first_name", "last_name", "image_url", "username", "password", "email", "custom_fields", "config", "auth0_user_id", "subscription_ids", "stripe_sub_id", "stripe_sub_expiration_date", "stripe_customer_id", "subscription_product_names", "subscription_last_webhook_timestamp", "date_created", "last_active", "phone_number", "department", "join_date", "status") VALUES ('9747beb5-353c-4564-b056-a7f22af7e8c4', 'Sohaib', 'Ibrahim', NULL, 'sohaib_ibrahim1', '$2b$10$PQDThpCIES59NZ52O5pH8eEFA314sfQiBZvao7.RDLuh0s5dlgK2W', 'suhaibzaidi+1@gmail.com', [object Object], [object Object], NULL, , NULL, NULL, NULL, core, NULL, Tue Jul 29 2025 15:33:35 GMT+0500 (Pakistan Standard Time), NULL, '03320323482', 'Marketing', Wed Jul 30 2025 05:00:00 GMT+0500 (Pakistan Standard Time), 1);
INSERT INTO "lms_user" ("user_id", "first_name", "last_name", "image_url", "username", "password", "email", "custom_fields", "config", "auth0_user_id", "subscription_ids", "stripe_sub_id", "stripe_sub_expiration_date", "stripe_customer_id", "subscription_product_names", "subscription_last_webhook_timestamp", "date_created", "last_active", "phone_number", "department", "join_date", "status") VALUES ('9a2fb8b3-ab24-4c09-b758-d538560f3d96', 'Sohaib', '', NULL, 'sohaib_', '$2b$10$fks5pJroxO4/so5jSaGQlutdl7NbvmLsYnMpPwOylUr10HU2ojzk.', 'sohaib.ibrahimm@shispare.com', [object Object], [object Object], NULL, , NULL, NULL, NULL, premium, NULL, Wed Jul 23 2025 13:54:42 GMT+0500 (Pakistan Standard Time), NULL, '+1234567890', 'Marketing', Mon Jan 15 2024 05:00:00 GMT+0500 (Pakistan Standard Time), 0);
INSERT INTO "lms_user" ("user_id", "first_name", "last_name", "image_url", "username", "password", "email", "custom_fields", "config", "auth0_user_id", "subscription_ids", "stripe_sub_id", "stripe_sub_expiration_date", "stripe_customer_id", "subscription_product_names", "subscription_last_webhook_timestamp", "date_created", "last_active", "phone_number", "department", "join_date", "status") VALUES ('69aad07d-83ae-46f9-8c41-e499253779bf', 'Asfeen', '', NULL, 'asfeen_', '$2b$10$mulC05LWJhnRDhYC2jcOpO7AsJwUMckDeGPip.mIT0xziQU2ZN9hW', 'asfeen@gmail.com', [object Object], [object Object], NULL, , NULL, NULL, NULL, free, NULL, Tue Jul 29 2025 19:42:10 GMT+0500 (Pakistan Standard Time), NULL, '03320323482', 'Computer Science', Thu Jul 31 2025 05:00:00 GMT+0500 (Pakistan Standard Time), 1);
INSERT INTO "lms_user" ("user_id", "first_name", "last_name", "image_url", "username", "password", "email", "custom_fields", "config", "auth0_user_id", "subscription_ids", "stripe_sub_id", "stripe_sub_expiration_date", "stripe_customer_id", "subscription_product_names", "subscription_last_webhook_timestamp", "date_created", "last_active", "phone_number", "department", "join_date", "status") VALUES ('cb70585e-1126-4f4b-83e3-f7aae9f433bc', 'Sohaib', 'Ibrahim', NULL, 'sohaib_ibrahim2', '$2b$10$13nPyLurNzFmw425Oj33V./OC6kkbvCLVhanjgv5DlIRqm9bVNSrC', 'sohaibzaidi2@gmail.com', [object Object], [object Object], NULL, , NULL, NULL, NULL, advance, NULL, Thu Aug 07 2025 14:06:33 GMT+0500 (Pakistan Standard Time), NULL, '03320323482', 'Computer Science', Wed Aug 06 2025 05:00:00 GMT+0500 (Pakistan Standard Time), 1);


-- Table: migrations
CREATE TABLE IF NOT EXISTS "migrations" (
  "id" integer NOT NULL DEFAULT nextval('migrations_id_seq'::regclass),
  "timestamp" bigint NOT NULL,
  "name" character varying NOT NULL
);

-- Data for table: migrations
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (6, '1752764032213', 'SeedPermissions1752764032213');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (11, '1752764032214', 'ChangeUserStatusToNumber1752764032216');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (7, '1752764032211', 'AddRoleTimestamps1752764032212');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (8, '1752764032212', 'UpdatePermissionStructure1752764032211');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (9, '1752764032215', 'FixRolePermissionRelation1752764032210');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (10, '1752764032216', 'AddRoleStatus1752764032217');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (12, '1752764032214', 'AddUserFields1752764032214');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (13, '1752764032214', 'CreateExamEntities1752764032214');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (16, '1753692856727', 'AddPracticumFields1753692856727');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (17, '1752764032218', 'AddPracticumFields1752764032218');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (18, '1752764032219', 'UpdateExamScorePrecision1752764032219');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (19, '1752764032220', 'AddDifficultyLevelToQuestions1752764032220');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (20, '1752764032221', 'AddExamCategory1752764032221');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (21, '1752764032222', 'AddCategoryToQuestions1752764032222');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (22, '1752764032223', 'AddPointsToQuestions1752764032223');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (23, '1752764032224', 'CreateResourcesTable1752764032224');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (24, '1752764032225', 'CreateCategoriesAndUpdateResources1752764032225');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (25, '1752764032227', 'CreateAttachmentsTable1752764032227');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (38, '1753866430000', 'CreateQuestionLibraryTable1753866430000');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (39, '1753866440000', 'AddIsRequiredToQuestionLibrary1753866440000');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (40, '1753866445000', 'AddQuestionLibraryIdToExamQuestions1753866445000');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (41, '1753866500000', 'MoveDataToQuestionLibrary1753866500000');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (42, '1753962042379', 'UpdateRoleNamesToLowerCase1753962042379');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (43, '1754054962285', 'AddExamScore1754054962285');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (44, '1754301749653', 'CreateQuestionLibrary1754301749653');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (45, '1754301749654', 'CreateUserResourceInteractions1754301749654');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (54, '1754301749655', 'CreateCoreTables1754301749655');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (55, '1754301749656', 'CreateMigrationTables1754301749656');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (56, '1754301749657', 'CreateLmsUserTable1754301749657');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (57, '1754301749658', 'CreatePermissionAndRoleTables1754301749658');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (58, '1754301749659', 'CreateExamTables1754301749659');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (59, '1754301749660', 'CreateQuestionLibraryTable1754301749660');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (60, '1754301749661', 'CreateResourcesAndCategoriesTables1754301749661');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (61, '1754301749662', 'AddForeignKeysAndConstraints1754301749662');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (64, '1700000000006', 'CreateQuestionLibraryTable1700000000006');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (65, '1700000000009', 'CreateUserProfileTables1700000000009');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (66, '1700000000010', 'UpdateCourseTableStructure1700000000010');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (67, '1700000000011', 'CreateUserCourseInteractionsTable1700000000011');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (68, '1755087000000', 'CreateExamTimeslotsSimple1755087000000');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (69, '1755090000000', 'CreateExamBookingsTable1755090000000');
INSERT INTO "migrations" ("id", "timestamp", "name") VALUES (70, '1755091000000', 'AddCurrentQuestionIndexToExamInstances1755091000000');


-- Table: organization
CREATE TABLE IF NOT EXISTS "organization" (
  "organization_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "name" character varying NOT NULL,
  "address" character varying,
  "email" character varying,
  "logo_url" text,
  "config" jsonb,
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Data for table: organization
INSERT INTO "organization" ("organization_id", "name", "address", "email", "logo_url", "config", "created_at", "updated_at") VALUES ('123e4567-e89b-12d3-a456-426614174000', 'Nebula Academy', '123 Nebula St.', 'contact@nebulaacademy.com', 'https://example.com/logo_nebula.png', [object Object], Thu Jul 10 2025 18:33:31 GMT+0500 (Pakistan Standard Time), Thu Jul 10 2025 18:33:31 GMT+0500 (Pakistan Standard Time));


-- Table: pending_subscription
CREATE TABLE IF NOT EXISTS "pending_subscription" (
  "id" uuid NOT NULL,
  "email" character varying NOT NULL,
  "subscription_id" uuid NOT NULL,
  "stripe_sub_id" character varying NOT NULL,
  "stripe_sub_expiration_date" timestamp without time zone,
  "created_at" timestamp without time zone NOT NULL,
  "expires_at" timestamp without time zone NOT NULL,
  "claimed" boolean DEFAULT false
);


-- Table: permission
CREATE TABLE IF NOT EXISTS "permission" (
  "name" character varying NOT NULL,
  "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
  "module" character varying NOT NULL,
  "function" character varying NOT NULL,
  "action" character varying NOT NULL,
  "isActive" boolean NOT NULL DEFAULT true
);

-- Data for table: permission
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('create_users', '8ba62d45-8859-4611-87b8-adf7d6bb0726', 'User', 'Account', 'Create', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('view_users', '568778c4-b93c-4f83-8ab5-d1e621486840', 'User', 'Account', 'View', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('edit_users', '88061154-7615-4bfd-a802-f041fcba0c19', 'User', 'Account', 'Edit', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('create_roles', '52e7f4c5-0db3-460d-a648-ae21c3695e78', 'User', 'Roles', 'Create', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('view_roles', 'f096674f-213a-4a3b-9793-7bf5d86227a9', 'User', 'Roles', 'View', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('edit_roles', '731cf375-8554-4de9-b42a-9b8944e4671f', 'User', 'Roles', 'Edit', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('create_profile', 'b47585c1-f07c-4cdc-815c-4509d884549c', 'User', 'Profile', 'Create', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('view_profile', '25002c9b-5223-4722-bfe1-be26e0867a39', 'User', 'Profile', 'View', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('edit_profile', '25597ebc-b83e-4c9b-950d-59b6a532c545', 'User', 'Profile', 'Edit', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('create_courses', '3d2e9218-ce55-4b1c-8727-1c252d4782b1', 'User', 'Courses', 'Create', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('view_courses', '9eb5bbcf-ebd3-4650-b867-4afeb6dde4cd', 'User', 'Courses', 'View', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('edit_courses', 'ad67545d-5730-491a-be2a-a788dd5c74dc', 'User', 'Courses', 'Edit', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('create_content', 'f5c7b9ad-e500-4f29-a126-d42056ad90cf', 'Course', 'Content', 'Create', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('view_content', '0b4552f8-4eb8-478b-97de-41d020a73e79', 'Course', 'Content', 'View', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('edit_content', '6d43611d-cfeb-4163-a49d-77bb333b0cfd', 'Course', 'Content', 'Edit', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('create_resources', '7ba3c3d2-0236-4e7b-a76c-23663f6184fb', 'Course', 'Resources', 'Create', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('view_resources', 'e2fc1cae-5280-4733-a82c-660182439093', 'Course', 'Resources', 'View', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('edit_resources', 'c3c4c360-128f-4882-a177-c563a3149a16', 'Course', 'Resources', 'Edit', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('create_assessment', 'c99d9e50-784e-47a0-b1d2-fd0c24c83fb7', 'Course', 'Assessment', 'Create', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('view_assessment', 'f84b2faf-c99e-43e7-8d18-34195ba527af', 'Course', 'Assessment', 'View', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('edit_assessment', '57afc136-8b03-4491-bd5c-01df830f9aea', 'Course', 'Assessment', 'Edit', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('create_grading', '28b93487-70fb-4842-b308-ce635db1b80c', 'Course', 'Grading', 'Create', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('view_grading', '656d3846-8443-4d39-84ca-3e687a8a20c9', 'Course', 'Grading', 'View', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('edit_grading', 'd2219d2e-8a75-4f91-b295-c49334a9a1dc', 'Course', 'Grading', 'Edit', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('create_pricing', '49288d0f-a524-4a2e-a9da-78614b56a3d6', 'Course', 'Pricing', 'Create', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('view_pricing', '8e679609-e18d-439b-9c16-7c7a1b59b0d9', 'Course', 'Pricing', 'View', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('edit_pricing', 'ceab5238-b301-4d3a-9d1f-f3c2894d2a15', 'Course', 'Pricing', 'Edit', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('create_quizzes', '612fe2f5-6d3a-44ae-a582-e652704c6a0d', 'Assessment', 'Quizzes', 'Create', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('view_quizzes', 'e0835a3c-9c02-4ae8-9dde-764711ba0ca6', 'Assessment', 'Quizzes', 'View', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('edit_quizzes', '4388a0af-d538-4a33-afb2-5a811b0a15db', 'Assessment', 'Quizzes', 'Edit', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('create_assignments', '6f82bb29-7add-48f9-8c9a-a60addb3847b', 'Assessment', 'Assignments', 'Create', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('view_assignments', '0b3b57b3-34fa-42b4-84b3-02e6ff4778ef', 'Assessment', 'Assignments', 'View', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('edit_assignments', 'c19a9254-1a3f-475a-9f43-6dfc19099a55', 'Assessment', 'Assignments', 'Edit', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('create_practicum', 'e896ee19-dd4b-4b44-a5b9-ed06930e689d', 'Assessment', 'Practicum', 'Create', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('view_practicum', '228ed6ab-5762-4f85-8d19-5694e0df5e12', 'Assessment', 'Practicum', 'View', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('edit_practicum', '2c90ab1e-869e-4e50-892a-e440624a5c8f', 'Assessment', 'Practicum', 'Edit', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('User.Account.Create', '79346808-ade5-4b88-a5b7-800e80c37835', 'User', 'Account', 'Create', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('User.Roles.Create', '818a1e6e-73bf-4820-bbc9-4db354e0ddc0', 'User', 'Roles', 'Create', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('User.Profile.Create', '2f789c36-5ee2-4835-a05f-dbe42a868280', 'User', 'Profile', 'Create', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('User.Courses.Create', '0099cc42-e4a2-4250-9c62-5b91b44ab111', 'User', 'Courses', 'Create', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('Assessment.Quizzes.Create', '24e1af85-fa17-45eb-9b46-0af7e13862d1', 'Assessment', 'Quizzes', 'Create', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('Assessment.Quizzes.Edit', 'd6204be4-3216-43e6-8805-317f168e1982', 'Assessment', 'Quizzes', 'Edit', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('Assessment.Assignments.View', '1461ce65-9030-4f06-8d72-b0fbaf486aac', 'Assessment', 'Assignments', 'View', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('Assessment.Assignments.Edit', 'e1b876d4-034f-4d52-8063-e84ca9ce315e', 'Assessment', 'Assignments', 'Edit', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('Assessment.Practicum.Create', 'ba7ac132-d267-41d4-98de-82c7e04cd2a7', 'Assessment', 'Practicum', 'Create', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('Assessment.Practicum.Edit', '23bc8e37-95c4-4ade-8d36-e92acd806def', 'Assessment', 'Practicum', 'Edit', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('User.Account.Edit', '1d9798be-e2d1-4b58-bf04-53615cf05d2e', 'User', 'Account', 'Edit', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('User.Roles.Edit', '07999612-0cbc-4dd5-8e2c-ca4ec66ec4cb', 'User', 'Roles', 'Edit', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('User.Profile.Edit', '90aed638-1d47-4444-b0e9-b2476751e3cd', 'User', 'Profile', 'Edit', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('User.Courses.Edit', 'd3ee1447-6aca-4fea-a583-786d87a4e689', 'User', 'Courses', 'Edit', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('Course.Content.Create', '692ae987-e9b8-4c70-8218-66775c7e2473', 'Course', 'Content', 'Create', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('Course.Content.View', '49c523bb-b95a-49af-838c-e29d44d4c86e', 'Course', 'Content', 'View', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('Course.Resources.Create', '648eeed2-c88d-4a87-becc-0fbef3aa3a7d', 'Course', 'Resources', 'Create', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('Course.Resources.View', '95dcb949-6582-491a-b576-c9f65bd6ad1a', 'Course', 'Resources', 'View', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('Course.Assessment.Create', 'e8f9473e-aef6-4f31-8f94-80e87999a0a7', 'Course', 'Assessment', 'Create', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('Course.Assessment.View', '3d5dda17-e48b-48e2-b93a-1c8482f6cbfd', 'Course', 'Assessment', 'View', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('Course.Grading.Create', '0c936ca7-ee89-42c8-8c09-c486068e580b', 'Course', 'Grading', 'Create', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('Course.Grading.View', '7ed00c65-3ab3-401d-a51d-86dbdb1e61ca', 'Course', 'Grading', 'View', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('Course.Pricing.Create', 'c3631d90-f318-4e89-8b1b-956a8e342254', 'Course', 'Pricing', 'Create', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('Course.Pricing.View', '587b36f8-589b-413a-bee3-db2622847e4c', 'Course', 'Pricing', 'View', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('Assessment.Quizzes.View', 'a01f7821-62d2-4221-9212-05b566eca210', 'Assessment', 'Quizzes', 'View', true);
INSERT INTO "permission" ("name", "id", "module", "function", "action", "isActive") VALUES ('Assessment.Practicum.View', '4e79df48-6751-447b-ab83-0331bb918619', 'Assessment', 'Practicum', 'View', true);


-- Table: processed_stripe_events
CREATE TABLE IF NOT EXISTS "processed_stripe_events" (
  "id" integer NOT NULL DEFAULT nextval('processed_stripe_events_id_seq'::regclass),
  "stripe_event_id" text NOT NULL,
  "event_type" text NOT NULL,
  "status" text NOT NULL DEFAULT 'pending'::text,
  "error_message" text,
  "processed_at" timestamp with time zone,
  "created_at" timestamp with time zone DEFAULT now()
);


-- Table: profile_question_answers
CREATE TABLE IF NOT EXISTS "profile_question_answers" (
  "id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL,
  "question_id" uuid NOT NULL,
  "answer_value" text NOT NULL,
  "answer_metadata" jsonb,
  "created_at" timestamp without time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp without time zone NOT NULL DEFAULT now()
);


-- Table: profile_questions
CREATE TABLE IF NOT EXISTS "profile_questions" (
  "id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "question_text" character varying NOT NULL,
  "label" character varying,
  "description" text,
  "question_type" character varying NOT NULL DEFAULT 'single_choice'::character varying,
  "options" jsonb,
  "is_active" boolean NOT NULL DEFAULT true,
  "is_required" boolean NOT NULL DEFAULT false,
  "sort_order" integer NOT NULL DEFAULT 1,
  "weight" integer NOT NULL DEFAULT 1,
  "category" character varying,
  "created_at" timestamp without time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp without time zone NOT NULL DEFAULT now()
);


-- Table: question_library
CREATE TABLE IF NOT EXISTS "question_library" (
  "questionId" uuid NOT NULL DEFAULT uuid_generate_v4(),
  "questionText" text NOT NULL,
  "questionType" USER-DEFINED NOT NULL,
  "difficultyLevel" USER-DEFINED NOT NULL DEFAULT 'medium'::question_library_difficultylevel_enum,
  "category" USER-DEFINED NOT NULL DEFAULT 'general'::question_library_category_enum,
  "points" integer NOT NULL DEFAULT 1,
  "options" jsonb,
  "correctAnswer" jsonb,
  "explanation" text,
  "isActive" boolean NOT NULL DEFAULT true,
  "createdBy" uuid,
  "createdAt" timestamp without time zone NOT NULL DEFAULT now(),
  "updatedAt" timestamp without time zone NOT NULL DEFAULT now(),
  "isRequired" boolean NOT NULL DEFAULT false
);

-- Data for table: question_library
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('db99fcea-4657-4e7f-b1d2-5233430551e6', 'BSCS Stands for', 'multiple_choice', 'medium', 'general', 1, [object Object], [object Object], NULL, true, NULL, Tue Jul 29 2025 11:22:38 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 11:22:38 GMT+0500 (Pakistan Standard Time), false);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('16ad6a16-bf05-4064-81b5-8a2a0842a3f4', 'question 2', 'true_false', 'hard', 'programming', 1, [object Object], [object Object], '', true, NULL, Tue Jul 29 2025 11:49:38 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 11:49:38 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('7fabf2bc-c9e7-44d8-8c22-bf2daf2d7d4e', 'Question 2', 'multiple_choice', 'medium', 'science', 1, [object Object], [object Object], '', true, NULL, Tue Jul 29 2025 11:54:37 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 11:54:37 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('7e3ff567-8b50-458e-af11-38aa579b6944', 'Question 3', 'multiple_choice', 'hard', 'programming', 1, [object Object], [object Object], '', true, NULL, Tue Jul 29 2025 11:55:44 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 11:55:44 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('3562cd61-8b0c-4bee-80b6-2748bb4f3142', 'Question 1', 'multiple_choice', 'hard', 'science', 1, [object Object], [object Object], '', true, NULL, Tue Jul 29 2025 12:50:28 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 12:50:28 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('da11001b-3858-47a9-84d8-06dd78211ebf', 'sssssssssssssss', 'multiple_choice', 'hard', 'science', 1, [object Object], [object Object], '', true, NULL, Tue Jul 29 2025 12:55:06 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 12:55:06 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('6144429f-6fd8-4404-a400-6b96f9997b3e', 'asasasasasasas', 'multiple_choice', 'easy', 'science', 1, [object Object], [object Object], '', true, NULL, Tue Jul 29 2025 13:05:16 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 13:05:16 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('fa5e34b3-4bee-45e5-b468-767090e96b39', 'question 11111', 'multiple_choice', 'hard', 'programming', 1, [object Object], [object Object], '', true, NULL, Tue Jul 29 2025 13:37:31 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 13:37:31 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('916795d2-d0f8-460a-928b-300ea28478d8', 'sssssssssssss', 'multiple_choice', 'hard', 'programming', 1, [object Object], [object Object], '', true, NULL, Tue Jul 29 2025 14:06:24 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 14:06:24 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('e1cd2921-f2db-4e20-81e3-4576fb3699c5', 'sasasasassasasa', 'multiple_choice', 'medium', 'general', 1, [object Object], [object Object], '', true, NULL, Tue Jul 29 2025 14:07:00 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 14:07:00 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('5e5f49fe-bdfe-4b94-903f-1518b21a1099', 'aaaaaaaaaaaaaaaaaa', 'multiple_choice', 'easy', 'mathematics', 1, [object Object], [object Object], '', true, NULL, Tue Jul 29 2025 14:10:03 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 14:10:03 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('c15a5d48-16ec-4496-8b2e-f016141d972e', 'qqqqqqqqqqqqqqqqqqqqqq', 'true_false', 'easy', 'mathematics', 1, [object Object], [object Object], '', true, NULL, Tue Jul 29 2025 14:10:39 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 14:10:39 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('7ee14c0b-2d47-4753-9a9a-e7c0e38ad26c', 'aaaaaaaaaaaaaaaaaa', 'multiple_choice', 'hard', 'mathematics', 1, [object Object], [object Object], '', true, NULL, Tue Jul 29 2025 18:14:47 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 18:14:47 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('1c28e745-9a7b-42d1-95ce-d9a5a7dc768d', 'what is science?', 'multiple_choice', 'easy', 'science', 1, [object Object], [object Object], '', true, NULL, Tue Jul 29 2025 19:02:19 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 19:02:19 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('badc5c45-1427-49c3-8096-f34b9586f501', 'Which keyword is used to define a function in Python?
', 'multiple_choice', 'easy', 'programming', 1, [object Object], [object Object], '', true, NULL, Tue Jul 29 2025 19:49:00 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 19:49:00 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('777a3013-3578-49b7-919d-91bf52eadc76', 'Which keyword is used to define a function in Python?
', 'multiple_choice', 'easy', 'programming', 1, [object Object], [object Object], '', true, NULL, Tue Jul 29 2025 19:51:04 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 19:51:04 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('17578e68-9819-4d2d-9684-e6fc35ac1127', 'Which of the following sorting algorithms has the best worst-case runtime complexity?', 'multiple_choice', 'hard', 'computer_science', 1, [object Object], [object Object], 'Merge Sort has the best worst-case runtime complexity of O(n log n), which is more efficient than Bubble Sort, Insertion Sort, and Quick Sort in their worst cases.', true, NULL, Thu Aug 07 2025 19:02:49 GMT+0500 (Pakistan Standard Time), Thu Aug 07 2025 19:02:49 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('781a0849-40c2-4e42-a018-7c966c50b7c0', 'In object-oriented programming, what is the process of deriving a new class from an existing one called?', 'multiple_choice', 'hard', 'computer_science', 1, [object Object], [object Object], 'Inheritance is the process by which a ''child'' class derives the properties and functionality of a ''parent'' class. The other options - Encapsulation, Polymorphism, and Abstraction - are also key concepts in object-oriented programming, but do not refer to this process.', true, NULL, Thu Aug 07 2025 19:02:49 GMT+0500 (Pakistan Standard Time), Thu Aug 07 2025 19:02:49 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('7cd429c4-2a2b-4ef9-a50d-a195990ec15b', 'What is the space complexity of a recursive function that solves a problem of size N by recursively solving two sub-problems of size N/2?', 'multiple_choice', 'hard', 'computer_science', 1, [object Object], [object Object], 'The space complexity of such a function is O(log N). This is because each recursive call is added to the call stack and takes up space. Since the problem size is halved at each step, the maximum depth of the recursion tree, which equals the maximum size of the stack, is log N.', true, NULL, Thu Aug 07 2025 19:02:49 GMT+0500 (Pakistan Standard Time), Thu Aug 07 2025 19:02:49 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('03c37b5d-6173-4a4a-accd-374fee10b2c6', 'Which of the following is not a data type in Python?', 'multiple_choice', 'medium', 'programming', 1, [object Object], [object Object], 'Python does not have a ''char'' data type. Instead, single characters are represented as a string with length 1.', true, NULL, Thu Aug 07 2025 19:34:35 GMT+0500 (Pakistan Standard Time), Thu Aug 07 2025 19:34:35 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('88e2f8c4-08a1-4a57-8efe-1d75a20860f8', 'In Python, what is the output of the following expression: ''Hello, World!''[1] ?', 'multiple_choice', 'medium', 'programming', 1, [object Object], [object Object], 'In Python, strings are indexed starting from 0. So, ''Hello, World!''[1] will return the second character of the string, which is ''e''.', true, NULL, Thu Aug 07 2025 19:34:35 GMT+0500 (Pakistan Standard Time), Thu Aug 07 2025 19:34:35 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('e21a4390-0954-4b97-9ea8-f00a2fb6c473', 'What is the purpose of the ''return'' keyword in Python functions?', 'multiple_choice', 'medium', 'programming', 1, [object Object], [object Object], 'The ''return'' keyword in Python is used to exit a function and return a value to the caller. If no expression is specified, ''None'' is returned.', true, NULL, Thu Aug 07 2025 19:34:35 GMT+0500 (Pakistan Standard Time), Thu Aug 07 2025 19:34:35 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('1063b6f9-8656-4695-a745-9046e1de87e5', 'How many unique binary trees can be constructed from a set of 5 distinct nodes?', 'multiple_choice', 'hard', 'mathematics', 1, [object Object], [object Object], 'The number of unique binary trees that can be constructed from a set of n distinct nodes is given by the nth Catalan number. The 5th Catalan number is 42.', true, NULL, Thu Aug 07 2025 21:29:00 GMT+0500 (Pakistan Standard Time), Thu Aug 07 2025 21:29:00 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('fe0d89d7-1879-4e5d-b6b4-d87c09c57a19', 'What is the minimum number of comparisons required to find the smallest and largest elements in an array of n numbers?', 'multiple_choice', 'hard', 'mathematics', 1, [object Object], [object Object], 'By employing a divide-and-conquer strategy we can find the smallest and largest elements with approximately 3n/2 - 2 comparisons.', true, NULL, Thu Aug 07 2025 21:29:00 GMT+0500 (Pakistan Standard Time), Thu Aug 07 2025 21:29:00 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('144da069-6f2c-4f78-b7ab-ceb5cbf9a73b', 'In a graph with n vertices, what is the maximum number of edges it can have without creating a cycle?', 'multiple_choice', 'hard', 'mathematics', 1, [object Object], [object Object], 'A graph without cycles is a tree. A tree with n vertices always contains n-1 edges.', true, NULL, Thu Aug 07 2025 21:29:00 GMT+0500 (Pakistan Standard Time), Thu Aug 07 2025 21:29:00 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('cb9a268f-7d49-4f89-b51c-d6930778bfa7', 'Given the recurrence relation T(n) = 2T(n/2) + n, what is its time complexity using the Master Theorem?', 'multiple_choice', 'hard', 'mathematics', 1, [object Object], [object Object], 'Using Master Theorem, we can derive that the recurrence T(n) = 2T(n/2) + n corresponds to the case of O(n log n) time complexity.', true, NULL, Thu Aug 07 2025 21:29:00 GMT+0500 (Pakistan Standard Time), Thu Aug 07 2025 21:29:00 GMT+0500 (Pakistan Standard Time), true);
INSERT INTO "question_library" ("questionId", "questionText", "questionType", "difficultyLevel", "category", "points", "options", "correctAnswer", "explanation", "isActive", "createdBy", "createdAt", "updatedAt", "isRequired") VALUES ('0e49a081-7183-426a-a74a-57707c5ae07c', 'What is the time complexity of the Fast Fourier Transform (FFT) algorithm?', 'multiple_choice', 'hard', 'mathematics', 1, [object Object], [object Object], 'The FFT is a divide-and-conquer algorithm, which breaks down a DFT of size n into many smaller DFTs of sizes n/2, recursively, until manageable. This leads to a time complexity of O(n log n).', true, NULL, Thu Aug 07 2025 21:29:00 GMT+0500 (Pakistan Standard Time), Thu Aug 07 2025 21:29:00 GMT+0500 (Pakistan Standard Time), true);


-- Table: quiz
CREATE TABLE IF NOT EXISTS "quiz" (
  "quiz_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "title" character varying NOT NULL,
  "description" text,
  "quiz_location" text
);

-- Data for table: quiz
INSERT INTO "quiz" ("quiz_id", "title", "description", "quiz_location") VALUES ('123e4567-e89b-12d3-a456-426614175001', 'Python Basics Quiz', 'Test your knowledge of Python basics, including variables and control structures.', 'https://edu-space.nyc3.digitaloceanspaces.com/python_programming/quizzes/python_basics');
INSERT INTO "quiz" ("quiz_id", "title", "description", "quiz_location") VALUES ('123e4567-e89b-12d3-a456-426614175002', 'Python Functions Quiz', 'Assess your understanding of Python functions and file handling.', 'https://edu-space.nyc3.digitaloceanspaces.com/python_programming/quizzes/functions');
INSERT INTO "quiz" ("quiz_id", "title", "description", "quiz_location") VALUES ('123e4567-e89b-12d3-a456-426614175003', 'Resilience Strategies Quiz', 'Evaluate your understanding of resilience strategies covered in Module 1.', 'https://edu-space.nyc3.digitaloceanspaces.com/resilience_training/quizzes/strategies');
INSERT INTO "quiz" ("quiz_id", "title", "description", "quiz_location") VALUES ('123e4567-e89b-12d3-a456-426614175004', 'Building Resilience Quiz', 'Test your ability to build and apply resilience strategies in real-world scenarios.', 'https://edu-space.nyc3.digitaloceanspaces.com/resilience_training/quizzes/building_resilience');
INSERT INTO "quiz" ("quiz_id", "title", "description", "quiz_location") VALUES ('123e4567-e89b-12d3-a456-426614175005', 'Automation Basics Quiz', 'Quiz on automation tools and concepts.', 'https://edu-space.nyc3.digitaloceanspaces.com/business_automation/quizzes/basics');
INSERT INTO "quiz" ("quiz_id", "title", "description", "quiz_location") VALUES ('123e4567-e89b-12d3-a456-426614175006', 'Advanced Automation Quiz', 'Challenge your knowledge of advanced automation techniques.', 'https://edu-space.nyc3.digitaloceanspaces.com/business_automation/quizzes/advanced');
INSERT INTO "quiz" ("quiz_id", "title", "description", "quiz_location") VALUES ('123e4567-e89b-12d3-a456-426614175007', 'HTML & CSS Quiz', 'Test your understanding of HTML and CSS basics.', 'https://edu-space.nyc3.digitaloceanspaces.com/fullstack_bootcamp/quizzes/html_css');
INSERT INTO "quiz" ("quiz_id", "title", "description", "quiz_location") VALUES ('123e4567-e89b-12d3-a456-426614175008', 'JavaScript Quiz', 'Evaluate your JavaScript programming skills.', 'https://edu-space.nyc3.digitaloceanspaces.com/fullstack_bootcamp/quizzes/javascript');
INSERT INTO "quiz" ("quiz_id", "title", "description", "quiz_location") VALUES ('123e4567-e89b-12d3-a456-426614175009', 'Test Curriculum Quiz 1', 'A demo quiz for testing purposes.', 'https://edu-space.nyc3.digitaloceanspaces.com/test_curriculum/quizzes/demo_quiz1');


-- Table: quiz_instance
CREATE TABLE IF NOT EXISTS "quiz_instance" (
  "instance_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "quiz_id" uuid,
  "user_id" uuid,
  "questions" jsonb,
  "responses" jsonb,
  "timestamp" timestamp without time zone,
  "score" integer
);

-- Data for table: quiz_instance
INSERT INTO "quiz_instance" ("instance_id", "quiz_id", "user_id", "questions", "responses", "timestamp", "score") VALUES ('123e4567-e89b-12d3-a456-426614175100', '123e4567-e89b-12d3-a456-426614175001', '123e4567-e89b-12d3-a456-426614175001', [object Object], [object Object], Wed Jan 01 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 85);
INSERT INTO "quiz_instance" ("instance_id", "quiz_id", "user_id", "questions", "responses", "timestamp", "score") VALUES ('123e4567-e89b-12d3-a456-426614175101', '123e4567-e89b-12d3-a456-426614175002', '123e4567-e89b-12d3-a456-426614175001', [object Object], [object Object], Thu Jan 02 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 92);
INSERT INTO "quiz_instance" ("instance_id", "quiz_id", "user_id", "questions", "responses", "timestamp", "score") VALUES ('123e4567-e89b-12d3-a456-426614175102', '123e4567-e89b-12d3-a456-426614175003', '123e4567-e89b-12d3-a456-426614175002', [object Object], [object Object], Fri Jan 03 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 100);
INSERT INTO "quiz_instance" ("instance_id", "quiz_id", "user_id", "questions", "responses", "timestamp", "score") VALUES ('123e4567-e89b-12d3-a456-426614175103', '123e4567-e89b-12d3-a456-426614175004', '123e4567-e89b-12d3-a456-426614175002', [object Object], [object Object], Sat Jan 04 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 95);
INSERT INTO "quiz_instance" ("instance_id", "quiz_id", "user_id", "questions", "responses", "timestamp", "score") VALUES ('123e4567-e89b-12d3-a456-426614175104', '123e4567-e89b-12d3-a456-426614175005', '123e4567-e89b-12d3-a456-426614175003', [object Object], [object Object], Sun Jan 05 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 78);
INSERT INTO "quiz_instance" ("instance_id", "quiz_id", "user_id", "questions", "responses", "timestamp", "score") VALUES ('123e4567-e89b-12d3-a456-426614175105', '123e4567-e89b-12d3-a456-426614175006', '123e4567-e89b-12d3-a456-426614175004', [object Object], [object Object], Mon Jan 06 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 88);
INSERT INTO "quiz_instance" ("instance_id", "quiz_id", "user_id", "questions", "responses", "timestamp", "score") VALUES ('123e4567-e89b-12d3-a456-426614175106', '123e4567-e89b-12d3-a456-426614175007', '123e4567-e89b-12d3-a456-426614175005', [object Object], [object Object], Tue Jan 07 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 82);
INSERT INTO "quiz_instance" ("instance_id", "quiz_id", "user_id", "questions", "responses", "timestamp", "score") VALUES ('123e4567-e89b-12d3-a456-426614175107', '123e4567-e89b-12d3-a456-426614175008', '123e4567-e89b-12d3-a456-426614175006', [object Object], [object Object], Wed Jan 08 2025 00:00:00 GMT+0500 (Pakistan Standard Time), 91);
INSERT INTO "quiz_instance" ("instance_id", "quiz_id", "user_id", "questions", "responses", "timestamp", "score") VALUES ('123e4567-e89b-12d3-a456-426614175108', '123e4567-e89b-12d3-a456-426614175009', '123e4567-e89b-12d3-a456-426614175007', [object Object], [object Object], Thu Jul 10 2025 18:33:32 GMT+0500 (Pakistan Standard Time), 100);


-- Table: resource
CREATE TABLE IF NOT EXISTS "resource" (
  "resource_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "title" character varying NOT NULL,
  "description" text,
  "resource_type" character varying,
  "resource_url" text,
  "course_reference_id" uuid,
  "featured_image_url" text,
  "length_of_video" time without time zone,
  "quiz_id" uuid,
  "access_level_id" uuid,
  "organization_id" uuid,
  "tags" ARRAY,
  "author" character varying,
  "publisher" character varying,
  "keywords" ARRAY,
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);


-- Table: resource_access
CREATE TABLE IF NOT EXISTS "resource_access" (
  "resource_access_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "resource_id" uuid NOT NULL,
  "access_level_id" uuid NOT NULL,
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);


-- Table: resource_downloads
CREATE TABLE IF NOT EXISTS "resource_downloads" (
  "download_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "resource_id" uuid NOT NULL,
  "download_uri" text NOT NULL
);


-- Table: resource_topic
CREATE TABLE IF NOT EXISTS "resource_topic" (
  "resource_id" uuid NOT NULL,
  "topic_id" uuid NOT NULL
);


-- Table: resources
CREATE TABLE IF NOT EXISTS "resources" (
  "resource_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "title" character varying NOT NULL,
  "category_id" uuid NOT NULL,
  "format" USER-DEFINED NOT NULL DEFAULT 'other'::resources_format_enum,
  "course_id" uuid,
  "uploaded_by_id" uuid NOT NULL,
  "content" text,
  "is_active" boolean NOT NULL DEFAULT true,
  "download_count" integer NOT NULL DEFAULT 0,
  "view_count" integer NOT NULL DEFAULT 0,
  "created_at" timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP,
  "updated_at" timestamp without time zone NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Data for table: resources
INSERT INTO "resources" ("resource_id", "title", "category_id", "format", "course_id", "uploaded_by_id", "content", "is_active", "download_count", "view_count", "created_at", "updated_at") VALUES ('c2d2f33d-1b1a-4355-a448-8e2e2916832c', 'new res', 'bb178813-15b6-4d41-9927-8e6953ca072d', 'article', '1132c348-5862-4945-be0d-c1ce980f5d09', 'c2da153e-95e0-4232-be8c-ef3114822f8f', '<p style="text-align: initial;">asdasddsadssssssssssssssssssssssssssssssssssss</p>', true, 0, 4, Fri Aug 01 2025 17:44:07 GMT+0500 (Pakistan Standard Time), Fri Aug 01 2025 17:58:43 GMT+0500 (Pakistan Standard Time));
INSERT INTO "resources" ("resource_id", "title", "category_id", "format", "course_id", "uploaded_by_id", "content", "is_active", "download_count", "view_count", "created_at", "updated_at") VALUES ('8ed05875-0b9b-42ac-92b0-15f33add442e', 'A Mini Course on Time Management', '1da14859-fbcb-410f-9e86-3aad7c8baeb5', 'article', '1132c348-5862-4945-be0d-c1ce980f5d09', 'c2da153e-95e0-4232-be8c-ef3114822f8f', '<h1 style="text-align: initial;"><strong>Program a complete game today. No special software or installation is required. All you need is a text editor and a web browser.</strong></h1><p style="text-align: initial;"></p><p style="text-align: initial;"></p><p style="text-align: initial;"><strong>Description</strong></p><p style="text-align: initial;">At the end of this short course you''ll have programmed your first game. You''ll learn gameplay development fundamentals by really doing it—writing and running real code on your own machine.</p><p style="text-align: initial;">Each step of the course has the source code attached exactly as it should look at that time (click "View Resources" then "Downloadable Resources") for you to compare to or pick up from, so you can''t get stuck!</p><p style="text-align: initial;"><strong>Begin Your Game Programming Journey the Proven Way</strong></p><p style="text-align: initial;">"Make the simplest game possible." "Program a ball and paddle project." "Practice by first remaking something from the 1970s." All beginning developers hear this advice from more experienced peers... because it works!</p><p style="text-align: initial;">By following this approach you will:</p><ul><li><p style="text-align: initial;">Learn design from a fun classic that people know and enjoy.</p></li><li><p style="text-align: initial;">Start your practice today—now!—without waiting for an idea.</p></li><li><p style="text-align: initial;">Finish your game in hours or in a weekend, not over months.</p></li><li><p style="text-align: initial;">Understand every line of code used in the entire program.</p></li><li><p style="text-align: initial;">Avoid distraction from searching for or creating detailed art.</p></li><li><p style="text-align: initial;">Master the fundamentals needed to make your own games better.</p></li></ul><p style="text-align: initial;">You can program this game with a normal text editor and run it in the web browser you already have. No special software is needed.</p><p style="text-align: initial;">Though you''ll be coding in JavaScript for HTML5 canvas in this course, the focus is on common game programming concepts. You can later apply these same patterns to get quick results in other programming languages such as C#, Java, ActionScript 3, C++, or Python.</p><p style="text-align: initial;">I''m a private game development trainer, and for clients new to gameplay programming, this is exactly the material that I cover to get them started quickly. Within hours you will have finished programming your first project. This is the fastest way to get results. The momentum gained from doing this provides a solid foundation to give more advanced concepts meaning and context as you continue on in your journey of learning game development.</p><p style="text-align: initial;">(HTML5 Logo in the course image is by W3C, licensed under Creative Commons Attribution 3.0 Unported.)</p><h4 style="text-align: initial;"><strong>What you’ll learn</strong></h4><ul><li><p style="text-align: initial;">Display, position, and move filled shapes for retro and prototype gameplay</p></li><li><p style="text-align: initial;">Move a ball around your game space such that it bounces off boundaries</p></li><li><p style="text-align: initial;">Handle real-time mouse input</p></li><li><p style="text-align: initial;">Detect and respond to simple collisions</p></li><li><p style="text-align: initial;">Program very basic artificial intelligence</p></li><li><p style="text-align: initial;">Keep and display score during play</p></li><li><p style="text-align: initial;">Understand the subtle, key difference between a classic game in this style which is fun to play, versus one that isn''t</p></li><li><p style="text-align: initial;">Define and code a win condition and end state for your game</p></li></ul><h4 style="text-align: initial;"><strong>Are there any course requirements or prerequisites?</strong></h4><ul><li><p style="text-align: initial;">Very early on students will need to show file extensions in their operating system (explained briefly in the video)</p></li><li><p style="text-align: initial;">If a plain text editor is available that has programming features like line numbers and auto-indent (e.g., Notepad++ on PC, TextWrangler on Mac), that may be handy but is not necessary, as a generic text editor like Notepad or TextEdit will work fine for a program of this size</p></li></ul><h4 style="text-align: initial;"><strong>Who this course is for:</strong></h4><ul><li><p style="text-align: initial;">This is for anyone who wants a quick but thorough introduction to simple game programming in a way that doesn''t require any special software, downloads, or installations.</p></li><li><p style="text-align: initial;">If you''ve had at least a little exposure to generic programming concepts like variables, functions, and if-statements, you''ll have an advantage; however, in case you''ve never heard those terms, they''re explained briefly as they come up</p></li><li><p style="text-align: initial;">Although this a uses JavaScript and HTML5, it is not intended for someone who is focused on learning HTML5/JS for web page design</p></li></ul><p style="text-align: initial;"></p>', true, 5, 18, Fri Aug 01 2025 18:05:06 GMT+0500 (Pakistan Standard Time), Mon Aug 11 2025 17:32:13 GMT+0500 (Pakistan Standard Time));
INSERT INTO "resources" ("resource_id", "title", "category_id", "format", "course_id", "uploaded_by_id", "content", "is_active", "download_count", "view_count", "created_at", "updated_at") VALUES ('050829fc-516a-4ddc-8ceb-76e5588fcd55', 'new test updated 1', '7d065886-7dcf-4a0e-bca8-34e137e0ae21', 'video', '1132c348-5862-4945-be0d-c1ce980f5d09', 'c2da153e-95e0-4232-be8c-ef3114822f8f', '<h2 style="text-align: initial;"><strong>Course description</strong></h2><p style="text-align: initial;">AI is transforming how we live, work, and play. By enabling new technologies like self-driving cars and recommendation systems or improving old ones like medical diagnostics and search engines, the demand for expertise in AI and machine learning is growing rapidly. This course will enable you to take the first step toward solving important real-world problems and future-proofing your career.</p><p style="text-align: initial;"></p><p style="text-align: initial;">Thanks</p><p style="text-align: initial;">Sohaib</p>', false, 1, 6, Fri Aug 01 2025 17:15:16 GMT+0500 (Pakistan Standard Time), Fri Aug 01 2025 18:25:00 GMT+0500 (Pakistan Standard Time));


-- Table: role
CREATE TABLE IF NOT EXISTS "role" (
  "name" character varying NOT NULL,
  "id" uuid NOT NULL DEFAULT uuid_generate_v4(),
  "createdAt" timestamp without time zone NOT NULL DEFAULT now(),
  "updatedAt" timestamp without time zone NOT NULL DEFAULT now(),
  "status" boolean NOT NULL DEFAULT true,
  "description" text
);

-- Data for table: role
INSERT INTO "role" ("name", "id", "createdAt", "updatedAt", "status", "description") VALUES ('manager', 'fc27c560-868f-4a86-a344-7b001f3e397f', Fri Jul 25 2025 17:48:20 GMT+0500 (Pakistan Standard Time), Fri Jul 25 2025 17:49:13 GMT+0500 (Pakistan Standard Time), false, NULL);
INSERT INTO "role" ("name", "id", "createdAt", "updatedAt", "status", "description") VALUES ('instructor', '16103748-b97f-40fa-a6b2-94338e1f5f47', Tue Jul 29 2025 14:30:05 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 14:30:05 GMT+0500 (Pakistan Standard Time), true, NULL);
INSERT INTO "role" ("name", "id", "createdAt", "updatedAt", "status", "description") VALUES ('admin', 'fdea3508-e45a-4a3f-95eb-0a74652796ab', Tue Jul 29 2025 15:29:46 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 15:29:46 GMT+0500 (Pakistan Standard Time), true, 'System Administrator');
INSERT INTO "role" ("name", "id", "createdAt", "updatedAt", "status", "description") VALUES ('employee', 'f7f4409a-3747-45c0-b014-d83e2c128652', Tue Jul 29 2025 15:33:00 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 15:33:00 GMT+0500 (Pakistan Standard Time), true, NULL);
INSERT INTO "role" ("name", "id", "createdAt", "updatedAt", "status", "description") VALUES ('test', '6b290b7b-7813-4fd8-aa7b-5d45810a63bd', Tue Jul 29 2025 18:43:38 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 18:43:38 GMT+0500 (Pakistan Standard Time), true, NULL);
INSERT INTO "role" ("name", "id", "createdAt", "updatedAt", "status", "description") VALUES ('test1', '31a9facc-d6fe-491e-9cae-544c498df2e4', Tue Jul 29 2025 18:45:33 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 18:46:01 GMT+0500 (Pakistan Standard Time), true, NULL);
INSERT INTO "role" ("name", "id", "createdAt", "updatedAt", "status", "description") VALUES ('test3', '2602246b-a235-454a-a75b-f927c2d33bbb', Tue Jul 29 2025 18:48:56 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 18:50:02 GMT+0500 (Pakistan Standard Time), true, NULL);
INSERT INTO "role" ("name", "id", "createdAt", "updatedAt", "status", "description") VALUES ('pagination', '419f8d2b-f992-4bec-b97b-df19e89023ab', Tue Jul 29 2025 18:52:47 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 18:52:47 GMT+0500 (Pakistan Standard Time), true, NULL);
INSERT INTO "role" ("name", "id", "createdAt", "updatedAt", "status", "description") VALUES ('test5', 'd29ea14f-320c-42de-9487-f3ff6e1af9c8', Tue Jul 29 2025 18:52:58 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 18:52:58 GMT+0500 (Pakistan Standard Time), true, NULL);
INSERT INTO "role" ("name", "id", "createdAt", "updatedAt", "status", "description") VALUES ('test6', '7bc0bd1e-7e81-4456-8fba-2296cf803618', Tue Jul 29 2025 18:53:13 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 18:53:13 GMT+0500 (Pakistan Standard Time), true, NULL);
INSERT INTO "role" ("name", "id", "createdAt", "updatedAt", "status", "description") VALUES ('test7', '2a50c460-2bdb-409c-9b32-0c6a7a828731', Tue Jul 29 2025 18:53:30 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 18:53:30 GMT+0500 (Pakistan Standard Time), true, NULL);
INSERT INTO "role" ("name", "id", "createdAt", "updatedAt", "status", "description") VALUES ('test8', '2b6a25f3-02be-487e-97bd-a41ba7b5a862', Tue Jul 29 2025 18:53:46 GMT+0500 (Pakistan Standard Time), Tue Jul 29 2025 18:53:46 GMT+0500 (Pakistan Standard Time), true, NULL);
INSERT INTO "role" ("name", "id", "createdAt", "updatedAt", "status", "description") VALUES ('learner', 'f586da1a-81cd-4630-87ea-4b12809d1493', Thu Aug 07 2025 14:03:39 GMT+0500 (Pakistan Standard Time), Thu Aug 07 2025 14:03:39 GMT+0500 (Pakistan Standard Time), true, NULL);


-- Table: role_permissions
CREATE TABLE IF NOT EXISTS "role_permissions" (
  "role_id" uuid NOT NULL,
  "permission_id" uuid NOT NULL
);

-- Data for table: role_permissions
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('fc27c560-868f-4a86-a344-7b001f3e397f', '52e7f4c5-0db3-460d-a648-ae21c3695e78');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('fc27c560-868f-4a86-a344-7b001f3e397f', 'f096674f-213a-4a3b-9793-7bf5d86227a9');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('fc27c560-868f-4a86-a344-7b001f3e397f', '25002c9b-5223-4722-bfe1-be26e0867a39');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('fc27c560-868f-4a86-a344-7b001f3e397f', '3d2e9218-ce55-4b1c-8727-1c252d4782b1');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('fc27c560-868f-4a86-a344-7b001f3e397f', '9eb5bbcf-ebd3-4650-b867-4afeb6dde4cd');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('fc27c560-868f-4a86-a344-7b001f3e397f', 'e0835a3c-9c02-4ae8-9dde-764711ba0ca6');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('fc27c560-868f-4a86-a344-7b001f3e397f', 'b47585c1-f07c-4cdc-815c-4509d884549c');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('fc27c560-868f-4a86-a344-7b001f3e397f', '4388a0af-d538-4a33-afb2-5a811b0a15db');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('fc27c560-868f-4a86-a344-7b001f3e397f', 'c19a9254-1a3f-475a-9f43-6dfc19099a55');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('fc27c560-868f-4a86-a344-7b001f3e397f', '2c90ab1e-869e-4e50-892a-e440624a5c8f');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('16103748-b97f-40fa-a6b2-94338e1f5f47', '52e7f4c5-0db3-460d-a648-ae21c3695e78');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('16103748-b97f-40fa-a6b2-94338e1f5f47', '3d2e9218-ce55-4b1c-8727-1c252d4782b1');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('16103748-b97f-40fa-a6b2-94338e1f5f47', '8e679609-e18d-439b-9c16-7c7a1b59b0d9');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('16103748-b97f-40fa-a6b2-94338e1f5f47', '79346808-ade5-4b88-a5b7-800e80c37835');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('16103748-b97f-40fa-a6b2-94338e1f5f47', '2f789c36-5ee2-4835-a05f-dbe42a868280');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('16103748-b97f-40fa-a6b2-94338e1f5f47', 'd6204be4-3216-43e6-8805-317f168e1982');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('16103748-b97f-40fa-a6b2-94338e1f5f47', 'e1b876d4-034f-4d52-8063-e84ca9ce315e');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('16103748-b97f-40fa-a6b2-94338e1f5f47', '23bc8e37-95c4-4ade-8d36-e92acd806def');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('16103748-b97f-40fa-a6b2-94338e1f5f47', '49c523bb-b95a-49af-838c-e29d44d4c86e');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('16103748-b97f-40fa-a6b2-94338e1f5f47', '95dcb949-6582-491a-b576-c9f65bd6ad1a');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('16103748-b97f-40fa-a6b2-94338e1f5f47', '3d5dda17-e48b-48e2-b93a-1c8482f6cbfd');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('16103748-b97f-40fa-a6b2-94338e1f5f47', '7ed00c65-3ab3-401d-a51d-86dbdb1e61ca');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f7f4409a-3747-45c0-b014-d83e2c128652', '568778c4-b93c-4f83-8ab5-d1e621486840');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f7f4409a-3747-45c0-b014-d83e2c128652', 'f096674f-213a-4a3b-9793-7bf5d86227a9');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f7f4409a-3747-45c0-b014-d83e2c128652', '25002c9b-5223-4722-bfe1-be26e0867a39');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f7f4409a-3747-45c0-b014-d83e2c128652', '9eb5bbcf-ebd3-4650-b867-4afeb6dde4cd');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f7f4409a-3747-45c0-b014-d83e2c128652', 'e0835a3c-9c02-4ae8-9dde-764711ba0ca6');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f7f4409a-3747-45c0-b014-d83e2c128652', '0b3b57b3-34fa-42b4-84b3-02e6ff4778ef');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f7f4409a-3747-45c0-b014-d83e2c128652', '228ed6ab-5762-4f85-8d19-5694e0df5e12');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('6b290b7b-7813-4fd8-aa7b-5d45810a63bd', '52e7f4c5-0db3-460d-a648-ae21c3695e78');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('6b290b7b-7813-4fd8-aa7b-5d45810a63bd', '3d2e9218-ce55-4b1c-8727-1c252d4782b1');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('6b290b7b-7813-4fd8-aa7b-5d45810a63bd', '79346808-ade5-4b88-a5b7-800e80c37835');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('6b290b7b-7813-4fd8-aa7b-5d45810a63bd', '2f789c36-5ee2-4835-a05f-dbe42a868280');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('31a9facc-d6fe-491e-9cae-544c498df2e4', '52e7f4c5-0db3-460d-a648-ae21c3695e78');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('31a9facc-d6fe-491e-9cae-544c498df2e4', '3d2e9218-ce55-4b1c-8727-1c252d4782b1');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('31a9facc-d6fe-491e-9cae-544c498df2e4', 'f5c7b9ad-e500-4f29-a126-d42056ad90cf');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('31a9facc-d6fe-491e-9cae-544c498df2e4', '6f82bb29-7add-48f9-8c9a-a60addb3847b');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('31a9facc-d6fe-491e-9cae-544c498df2e4', '228ed6ab-5762-4f85-8d19-5694e0df5e12');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('31a9facc-d6fe-491e-9cae-544c498df2e4', 'b47585c1-f07c-4cdc-815c-4509d884549c');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('31a9facc-d6fe-491e-9cae-544c498df2e4', 'c99d9e50-784e-47a0-b1d2-fd0c24c83fb7');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('31a9facc-d6fe-491e-9cae-544c498df2e4', '2c90ab1e-869e-4e50-892a-e440624a5c8f');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('2602246b-a235-454a-a75b-f927c2d33bbb', 'f096674f-213a-4a3b-9793-7bf5d86227a9');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('2602246b-a235-454a-a75b-f927c2d33bbb', '25002c9b-5223-4722-bfe1-be26e0867a39');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('2602246b-a235-454a-a75b-f927c2d33bbb', '3d2e9218-ce55-4b1c-8727-1c252d4782b1');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('2602246b-a235-454a-a75b-f927c2d33bbb', '49288d0f-a524-4a2e-a9da-78614b56a3d6');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('2602246b-a235-454a-a75b-f927c2d33bbb', 'e0835a3c-9c02-4ae8-9dde-764711ba0ca6');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('2602246b-a235-454a-a75b-f927c2d33bbb', '0b3b57b3-34fa-42b4-84b3-02e6ff4778ef');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('2602246b-a235-454a-a75b-f927c2d33bbb', '228ed6ab-5762-4f85-8d19-5694e0df5e12');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('2602246b-a235-454a-a75b-f927c2d33bbb', '52e7f4c5-0db3-460d-a648-ae21c3695e78');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('2602246b-a235-454a-a75b-f927c2d33bbb', 'b47585c1-f07c-4cdc-815c-4509d884549c');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('2602246b-a235-454a-a75b-f927c2d33bbb', '0b4552f8-4eb8-478b-97de-41d020a73e79');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('2602246b-a235-454a-a75b-f927c2d33bbb', 'f84b2faf-c99e-43e7-8d18-34195ba527af');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('2602246b-a235-454a-a75b-f927c2d33bbb', '28b93487-70fb-4842-b308-ce635db1b80c');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('2602246b-a235-454a-a75b-f927c2d33bbb', '8e679609-e18d-439b-9c16-7c7a1b59b0d9');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('2602246b-a235-454a-a75b-f927c2d33bbb', '731cf375-8554-4de9-b42a-9b8944e4671f');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('2602246b-a235-454a-a75b-f927c2d33bbb', 'c19a9254-1a3f-475a-9f43-6dfc19099a55');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('2602246b-a235-454a-a75b-f927c2d33bbb', '2c90ab1e-869e-4e50-892a-e440624a5c8f');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('419f8d2b-f992-4bec-b97b-df19e89023ab', '25002c9b-5223-4722-bfe1-be26e0867a39');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('419f8d2b-f992-4bec-b97b-df19e89023ab', '0b3b57b3-34fa-42b4-84b3-02e6ff4778ef');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('419f8d2b-f992-4bec-b97b-df19e89023ab', '79346808-ade5-4b88-a5b7-800e80c37835');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('419f8d2b-f992-4bec-b97b-df19e89023ab', '95dcb949-6582-491a-b576-c9f65bd6ad1a');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('d29ea14f-320c-42de-9487-f3ff6e1af9c8', '52e7f4c5-0db3-460d-a648-ae21c3695e78');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('d29ea14f-320c-42de-9487-f3ff6e1af9c8', 'c3c4c360-128f-4882-a177-c563a3149a16');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('d29ea14f-320c-42de-9487-f3ff6e1af9c8', 'e1b876d4-034f-4d52-8063-e84ca9ce315e');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('7bc0bd1e-7e81-4456-8fba-2296cf803618', '568778c4-b93c-4f83-8ab5-d1e621486840');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('7bc0bd1e-7e81-4456-8fba-2296cf803618', '24e1af85-fa17-45eb-9b46-0af7e13862d1');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('7bc0bd1e-7e81-4456-8fba-2296cf803618', 'e8f9473e-aef6-4f31-8f94-80e87999a0a7');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('2a50c460-2bdb-409c-9b32-0c6a7a828731', '3d2e9218-ce55-4b1c-8727-1c252d4782b1');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('2a50c460-2bdb-409c-9b32-0c6a7a828731', '228ed6ab-5762-4f85-8d19-5694e0df5e12');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('2a50c460-2bdb-409c-9b32-0c6a7a828731', '49c523bb-b95a-49af-838c-e29d44d4c86e');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('2b6a25f3-02be-487e-97bd-a41ba7b5a862', '52e7f4c5-0db3-460d-a648-ae21c3695e78');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('2b6a25f3-02be-487e-97bd-a41ba7b5a862', 'f5c7b9ad-e500-4f29-a126-d42056ad90cf');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('2b6a25f3-02be-487e-97bd-a41ba7b5a862', '228ed6ab-5762-4f85-8d19-5694e0df5e12');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('2b6a25f3-02be-487e-97bd-a41ba7b5a862', 'f096674f-213a-4a3b-9793-7bf5d86227a9');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '568778c4-b93c-4f83-8ab5-d1e621486840');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '88061154-7615-4bfd-a802-f041fcba0c19');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '52e7f4c5-0db3-460d-a648-ae21c3695e78');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', 'f096674f-213a-4a3b-9793-7bf5d86227a9');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '25002c9b-5223-4722-bfe1-be26e0867a39');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '3d2e9218-ce55-4b1c-8727-1c252d4782b1');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '9eb5bbcf-ebd3-4650-b867-4afeb6dde4cd');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', 'f5c7b9ad-e500-4f29-a126-d42056ad90cf');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '6d43611d-cfeb-4163-a49d-77bb333b0cfd');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '7ba3c3d2-0236-4e7b-a76c-23663f6184fb');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', 'c3c4c360-128f-4882-a177-c563a3149a16');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '57afc136-8b03-4491-bd5c-01df830f9aea');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', 'd2219d2e-8a75-4f91-b295-c49334a9a1dc');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '49288d0f-a524-4a2e-a9da-78614b56a3d6');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '8e679609-e18d-439b-9c16-7c7a1b59b0d9');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', 'ceab5238-b301-4d3a-9d1f-f3c2894d2a15');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', 'e0835a3c-9c02-4ae8-9dde-764711ba0ca6');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '6f82bb29-7add-48f9-8c9a-a60addb3847b');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '0b3b57b3-34fa-42b4-84b3-02e6ff4778ef');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', 'e896ee19-dd4b-4b44-a5b9-ed06930e689d');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '228ed6ab-5762-4f85-8d19-5694e0df5e12');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '79346808-ade5-4b88-a5b7-800e80c37835');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '2f789c36-5ee2-4835-a05f-dbe42a868280');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '24e1af85-fa17-45eb-9b46-0af7e13862d1');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', 'd6204be4-3216-43e6-8805-317f168e1982');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', 'e1b876d4-034f-4d52-8063-e84ca9ce315e');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '23bc8e37-95c4-4ade-8d36-e92acd806def');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '07999612-0cbc-4dd5-8e2c-ca4ec66ec4cb');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '90aed638-1d47-4444-b0e9-b2476751e3cd');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', 'd3ee1447-6aca-4fea-a583-786d87a4e689');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '49c523bb-b95a-49af-838c-e29d44d4c86e');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '95dcb949-6582-491a-b576-c9f65bd6ad1a');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', 'e8f9473e-aef6-4f31-8f94-80e87999a0a7');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '3d5dda17-e48b-48e2-b93a-1c8482f6cbfd');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '0c936ca7-ee89-42c8-8c09-c486068e580b');
INSERT INTO "role_permissions" ("role_id", "permission_id") VALUES ('f586da1a-81cd-4630-87ea-4b12809d1493', '7ed00c65-3ab3-401d-a51d-86dbdb1e61ca');


-- Table: subscription
CREATE TABLE IF NOT EXISTS "subscription" (
  "subscription_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "organization_id" uuid NOT NULL,
  "access_level_id" uuid NOT NULL,
  "name" character varying NOT NULL,
  "description" text,
  "rank" integer NOT NULL,
  "price" numeric,
  "currency" character DEFAULT 'USD'::bpchar,
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Data for table: subscription
INSERT INTO "subscription" ("subscription_id", "organization_id", "access_level_id", "name", "description", "rank", "price", "currency", "created_at", "updated_at") VALUES ('123e4567-e89b-12d3-a456-426614174100', '123e4567-e89b-12d3-a456-426614174000', '123e4567-e89b-12d3-a456-426614174300', 'Free', 'Non-revenue items and external resources', 0, '0.00', 'USD', Thu Jul 10 2025 18:33:32 GMT+0500 (Pakistan Standard Time), Thu Jul 10 2025 18:33:32 GMT+0500 (Pakistan Standard Time));
INSERT INTO "subscription" ("subscription_id", "organization_id", "access_level_id", "name", "description", "rank", "price", "currency", "created_at", "updated_at") VALUES ('123e4567-e89b-12d3-a456-426614174101', '123e4567-e89b-12d3-a456-426614174000', '123e4567-e89b-12d3-a456-426614174301', 'Core', 'Full-stack web developer and business automation', 1, '9.99', 'USD', Thu Jul 10 2025 18:33:32 GMT+0500 (Pakistan Standard Time), Thu Jul 10 2025 18:33:32 GMT+0500 (Pakistan Standard Time));
INSERT INTO "subscription" ("subscription_id", "organization_id", "access_level_id", "name", "description", "rank", "price", "currency", "created_at", "updated_at") VALUES ('123e4567-e89b-12d3-a456-426614174102', '123e4567-e89b-12d3-a456-426614174000', '123e4567-e89b-12d3-a456-426614174302', 'Elevate', 'Career services and AI for career planning', 2, '14.99', 'USD', Thu Jul 10 2025 18:33:32 GMT+0500 (Pakistan Standard Time), Thu Jul 10 2025 18:33:32 GMT+0500 (Pakistan Standard Time));
INSERT INTO "subscription" ("subscription_id", "organization_id", "access_level_id", "name", "description", "rank", "price", "currency", "created_at", "updated_at") VALUES ('123e4567-e89b-12d3-a456-426614174103', '123e4567-e89b-12d3-a456-426614174000', '123e4567-e89b-12d3-a456-426614174303', 'Advance', 'Accessibility, data structures, and AI development', 3, '19.99', 'USD', Thu Jul 10 2025 18:33:32 GMT+0500 (Pakistan Standard Time), Thu Jul 10 2025 18:33:32 GMT+0500 (Pakistan Standard Time));
INSERT INTO "subscription" ("subscription_id", "organization_id", "access_level_id", "name", "description", "rank", "price", "currency", "created_at", "updated_at") VALUES ('123e4567-e89b-12d3-a456-426614174104', '123e4567-e89b-12d3-a456-426614174000', '123e4567-e89b-12d3-a456-426614174304', 'Summit', 'Psych safety and growth mindset', 4, '24.99', 'USD', Thu Jul 10 2025 18:33:32 GMT+0500 (Pakistan Standard Time), Thu Jul 10 2025 18:33:32 GMT+0500 (Pakistan Standard Time));


-- Table: topic
CREATE TABLE IF NOT EXISTS "topic" (
  "topic_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "name" character varying NOT NULL,
  "parent_topic_id" uuid,
  "description" text,
  "organization_id" uuid,
  "created_at" timestamp without time zone DEFAULT now(),
  "updated_at" timestamp without time zone DEFAULT now()
);


-- Table: user_certification
CREATE TABLE IF NOT EXISTS "user_certification" (
  "user_certification_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid,
  "course_id" uuid,
  "certification_instance_id" uuid,
  "pdf_url" text
);

-- Data for table: user_certification
INSERT INTO "user_certification" ("user_certification_id", "user_id", "course_id", "certification_instance_id", "pdf_url") VALUES ('123e4567-e89b-12d3-a456-426614175400', '123e4567-e89b-12d3-a456-426614175001', NULL, '123e4567-e89b-12d3-a456-426614175300', 'https://edu-space.nyc3.digitaloceanspaces.com/user_certifications/demo_instructor_python_cert.pdf');
INSERT INTO "user_certification" ("user_certification_id", "user_id", "course_id", "certification_instance_id", "pdf_url") VALUES ('123e4567-e89b-12d3-a456-426614175401', '123e4567-e89b-12d3-a456-426614175001', NULL, '123e4567-e89b-12d3-a456-426614175301', 'https://edu-space.nyc3.digitaloceanspaces.com/user_certifications/demo_instructor_resilience_cert.pdf');
INSERT INTO "user_certification" ("user_certification_id", "user_id", "course_id", "certification_instance_id", "pdf_url") VALUES ('123e4567-e89b-12d3-a456-426614175402', '123e4567-e89b-12d3-a456-426614175002', NULL, '123e4567-e89b-12d3-a456-426614175302', 'https://edu-space.nyc3.digitaloceanspaces.com/user_certifications/demo_admin_business_automation_cert.pdf');
INSERT INTO "user_certification" ("user_certification_id", "user_id", "course_id", "certification_instance_id", "pdf_url") VALUES ('123e4567-e89b-12d3-a456-426614175403', '123e4567-e89b-12d3-a456-426614175002', NULL, '123e4567-e89b-12d3-a456-426614175303', 'https://edu-space.nyc3.digitaloceanspaces.com/user_certifications/demo_admin_fullstack_cert.pdf');
INSERT INTO "user_certification" ("user_certification_id", "user_id", "course_id", "certification_instance_id", "pdf_url") VALUES ('123e4567-e89b-12d3-a456-426614175404', '123e4567-e89b-12d3-a456-426614175003', NULL, '123e4567-e89b-12d3-a456-426614175304', 'https://edu-space.nyc3.digitaloceanspaces.com/user_certifications/student_basic_python_cert.pdf');
INSERT INTO "user_certification" ("user_certification_id", "user_id", "course_id", "certification_instance_id", "pdf_url") VALUES ('123e4567-e89b-12d3-a456-426614175405', '123e4567-e89b-12d3-a456-426614175004', NULL, '123e4567-e89b-12d3-a456-426614175305', 'https://edu-space.nyc3.digitaloceanspaces.com/user_certifications/student_standard_resilience_cert.pdf');
INSERT INTO "user_certification" ("user_certification_id", "user_id", "course_id", "certification_instance_id", "pdf_url") VALUES ('123e4567-e89b-12d3-a456-426614175406', '123e4567-e89b-12d3-a456-426614175005', NULL, '123e4567-e89b-12d3-a456-426614175306', 'https://edu-space.nyc3.digitaloceanspaces.com/user_certifications/student_elevate_business_automation_cert.pdf');
INSERT INTO "user_certification" ("user_certification_id", "user_id", "course_id", "certification_instance_id", "pdf_url") VALUES ('123e4567-e89b-12d3-a456-426614175407', '123e4567-e89b-12d3-a456-426614175006', NULL, '123e4567-e89b-12d3-a456-426614175307', 'https://edu-space.nyc3.digitaloceanspaces.com/user_certifications/student_advance_fullstack_cert.pdf');
INSERT INTO "user_certification" ("user_certification_id", "user_id", "course_id", "certification_instance_id", "pdf_url") VALUES ('123e4567-e89b-12d3-a456-426614175408', '123e4567-e89b-12d3-a456-426614175007', NULL, '123e4567-e89b-12d3-a456-426614175308', 'https://edu-space.nyc3.digitaloceanspaces.com/user_certifications/test_curriculum_cert.pdf');


-- Table: user_course_interactions
CREATE TABLE IF NOT EXISTS "user_course_interactions" (
  "interaction_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL,
  "course_id" uuid NOT NULL,
  "interaction_type" USER-DEFINED NOT NULL,
  "is_active" boolean NOT NULL DEFAULT true,
  "metadata" jsonb,
  "created_at" timestamp without time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp without time zone NOT NULL DEFAULT now()
);


-- Table: user_folder
CREATE TABLE IF NOT EXISTS "user_folder" (
  "user_folder_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid,
  "folder_id" uuid,
  "assigned_at" timestamp without time zone DEFAULT now()
);


-- Table: user_org
CREATE TABLE IF NOT EXISTS "user_org" (
  "user_org_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid,
  "organization_id" uuid,
  "is_admin" boolean DEFAULT false,
  "role" character varying,
  "updated_at" timestamp without time zone DEFAULT now()
);

-- Data for table: user_org
INSERT INTO "user_org" ("user_org_id", "user_id", "organization_id", "is_admin", "role", "updated_at") VALUES ('b1ba12f4-1e26-48e3-bee2-e999e6188907', '123e4567-e89b-12d3-a456-426614175001', '123e4567-e89b-12d3-a456-426614174000', false, 'instructor', Thu Jul 10 2025 18:33:31 GMT+0500 (Pakistan Standard Time));
INSERT INTO "user_org" ("user_org_id", "user_id", "organization_id", "is_admin", "role", "updated_at") VALUES ('57bb868b-d6e7-48dc-a0b5-18b57467cc20', '123e4567-e89b-12d3-a456-426614175002', '123e4567-e89b-12d3-a456-426614174000', true, 'admin', Thu Jul 10 2025 18:33:31 GMT+0500 (Pakistan Standard Time));
INSERT INTO "user_org" ("user_org_id", "user_id", "organization_id", "is_admin", "role", "updated_at") VALUES ('484172d4-4cd8-4e0c-96b2-7ac4be17161b', '123e4567-e89b-12d3-a456-426614175003', '123e4567-e89b-12d3-a456-426614174000', false, 'student', Thu Jul 10 2025 18:33:31 GMT+0500 (Pakistan Standard Time));
INSERT INTO "user_org" ("user_org_id", "user_id", "organization_id", "is_admin", "role", "updated_at") VALUES ('ac3fbb33-d834-496e-89e2-00a7392ac9aa', '123e4567-e89b-12d3-a456-426614175004', '123e4567-e89b-12d3-a456-426614174000', false, 'student', Thu Jul 10 2025 18:33:31 GMT+0500 (Pakistan Standard Time));
INSERT INTO "user_org" ("user_org_id", "user_id", "organization_id", "is_admin", "role", "updated_at") VALUES ('9dfd3756-2b80-4d25-9a7c-ac113a399fda', '123e4567-e89b-12d3-a456-426614175005', '123e4567-e89b-12d3-a456-426614174000', false, 'student', Thu Jul 10 2025 18:33:31 GMT+0500 (Pakistan Standard Time));
INSERT INTO "user_org" ("user_org_id", "user_id", "organization_id", "is_admin", "role", "updated_at") VALUES ('92245cfd-8f05-4a13-8616-838a1fc70092', '123e4567-e89b-12d3-a456-426614175006', '123e4567-e89b-12d3-a456-426614174000', false, 'student', Thu Jul 10 2025 18:33:31 GMT+0500 (Pakistan Standard Time));
INSERT INTO "user_org" ("user_org_id", "user_id", "organization_id", "is_admin", "role", "updated_at") VALUES ('b3638a5f-5a5f-452f-8275-4b59a5a028ba', '123e4567-e89b-12d3-a456-426614175007', '123e4567-e89b-12d3-a456-426614174000', false, 'student', Thu Jul 10 2025 18:33:31 GMT+0500 (Pakistan Standard Time));


-- Table: user_permissions
CREATE TABLE IF NOT EXISTS "user_permissions" (
  "user_id" uuid NOT NULL,
  "permission_id" uuid NOT NULL
);


-- Table: user_profile
CREATE TABLE IF NOT EXISTS "user_profile" (
  "id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL,
  "bio" text,
  "linkedin_url" character varying,
  "website_url" character varying,
  "portfolio_url" character varying,
  "phone" character varying,
  "resume_path" character varying,
  "skills_and_interests" jsonb,
  "career_stage" character varying NOT NULL DEFAULT 'Learner'::character varying,
  "created_at" timestamp without time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp without time zone NOT NULL DEFAULT now()
);


-- Table: user_resource_interactions
CREATE TABLE IF NOT EXISTS "user_resource_interactions" (
  "interaction_id" uuid NOT NULL DEFAULT gen_random_uuid(),
  "user_id" uuid NOT NULL,
  "resource_id" uuid NOT NULL,
  "interaction_type" USER-DEFINED NOT NULL,
  "is_active" boolean NOT NULL DEFAULT true,
  "created_at" timestamp without time zone NOT NULL DEFAULT now(),
  "updated_at" timestamp without time zone NOT NULL DEFAULT now()
);

-- Data for table: user_resource_interactions
INSERT INTO "user_resource_interactions" ("interaction_id", "user_id", "resource_id", "interaction_type", "is_active", "created_at", "updated_at") VALUES ('50047a91-2dbc-4e75-9561-9e85a13b050b', 'cb70585e-1126-4f4b-83e3-f7aae9f433bc', '8ed05875-0b9b-42ac-92b0-15f33add442e', 'like', false, Fri Aug 08 2025 18:54:40 GMT+0500 (Pakistan Standard Time), Fri Aug 08 2025 18:54:42 GMT+0500 (Pakistan Standard Time));
INSERT INTO "user_resource_interactions" ("interaction_id", "user_id", "resource_id", "interaction_type", "is_active", "created_at", "updated_at") VALUES ('88915ab0-38d8-4b0f-a58d-7c70cbb10f3d', 'cb70585e-1126-4f4b-83e3-f7aae9f433bc', '8ed05875-0b9b-42ac-92b0-15f33add442e', 'dislike', false, Fri Aug 08 2025 18:54:43 GMT+0500 (Pakistan Standard Time), Fri Aug 08 2025 18:54:44 GMT+0500 (Pakistan Standard Time));
INSERT INTO "user_resource_interactions" ("interaction_id", "user_id", "resource_id", "interaction_type", "is_active", "created_at", "updated_at") VALUES ('c85c66ff-bc79-4d3b-975a-95a1c92eb8f7', 'cb70585e-1126-4f4b-83e3-f7aae9f433bc', '8ed05875-0b9b-42ac-92b0-15f33add442e', 'favorite', true, Fri Aug 08 2025 18:30:34 GMT+0500 (Pakistan Standard Time), Mon Aug 11 2025 17:32:46 GMT+0500 (Pakistan Standard Time));


-- Table: user_roles
CREATE TABLE IF NOT EXISTS "user_roles" (
  "user_id" uuid NOT NULL,
  "role_id" uuid NOT NULL
);

-- Data for table: user_roles
INSERT INTO "user_roles" ("user_id", "role_id") VALUES ('17a6f06d-9909-4249-978c-40f18d7edf09', 'fc27c560-868f-4a86-a344-7b001f3e397f');
INSERT INTO "user_roles" ("user_id", "role_id") VALUES ('1731b249-e459-4c0e-a118-33b51fce5d04', 'fc27c560-868f-4a86-a344-7b001f3e397f');
INSERT INTO "user_roles" ("user_id", "role_id") VALUES ('30564fd1-7ba3-4f44-8436-b94807537d86', '16103748-b97f-40fa-a6b2-94338e1f5f47');
INSERT INTO "user_roles" ("user_id", "role_id") VALUES ('c2da153e-95e0-4232-be8c-ef3114822f8f', 'fdea3508-e45a-4a3f-95eb-0a74652796ab');
INSERT INTO "user_roles" ("user_id", "role_id") VALUES ('9747beb5-353c-4564-b056-a7f22af7e8c4', 'f7f4409a-3747-45c0-b014-d83e2c128652');
INSERT INTO "user_roles" ("user_id", "role_id") VALUES ('29735cc4-20a6-41b8-81f8-493d347a809c', 'f7f4409a-3747-45c0-b014-d83e2c128652');
INSERT INTO "user_roles" ("user_id", "role_id") VALUES ('69aad07d-83ae-46f9-8c41-e499253779bf', 'fdea3508-e45a-4a3f-95eb-0a74652796ab');
INSERT INTO "user_roles" ("user_id", "role_id") VALUES ('cb70585e-1126-4f4b-83e3-f7aae9f433bc', 'f586da1a-81cd-4630-87ea-4b12809d1493');

