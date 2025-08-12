# Database Migrations

This directory contains all the database migrations for the Stellar LMS Backend project. These migrations ensure that the database schema is properly set up and maintained across different environments.

## Migration Overview

The migrations are designed to create a complete database schema with proper foreign key relationships, indexes, and constraints. All migrations use `CREATE TABLE IF NOT EXISTS` to ensure they can be run safely multiple times.

## Migration Files

### Core System Tables
1. **1754301749655-CreateCoreTables.ts** - Creates core business tables
   - `access_level` - Subscription access levels and pricing
   - `assignment` - Course assignments
   - `assignment_instance` - Individual assignment submissions
   - `certification` - Course certifications
   - `certification_instance` - Individual certification attempts
   - `course` - Learning courses
   - `course_comments` - Course comments and feedback
   - `course_progress` - User progress tracking
   - `folder` - User folders for organizing content
   - `folder_content` - Content within folders
   - `id_mappings` - External ID mappings
   - `organization` - Organization/company information
   - `pending_subscription` - Pending subscription claims
   - `processed_stripe_events` - Stripe webhook processing
   - `quiz` - Quiz definitions
   - `quiz_instance` - Individual quiz attempts
   - `resource` - Learning resources (original table)
   - `resource_access` - Resource access control
   - `resource_downloads` - Resource download tracking
   - `resource_topic` - Resource-topic relationships
   - `subscription` - Organization subscriptions
   - `topic` - Learning topics and categories
   - `user_certification` - User certification records
   - `user_folder` - User-folder assignments
   - `user_org` - User-organization relationships

2. **1754301749656-CreateMigrationTables.ts** - Creates migration tracking tables
   - `drizzle_migrations` - Drizzle ORM migration tracking
   - `migrations` - Legacy migration tracking

3. **1754301749657-CreateLmsUserTable.ts** - Creates the main user table
   - `lms_user` - User accounts and profiles

4. **1754301749658-CreatePermissionAndRoleTables.ts** - Creates authorization tables
   - `permission` - System permissions
   - `role` - User roles
   - `role_permissions` - Role-permission relationships
   - `user_roles` - User-role assignments
   - `user_permissions` - User-permission assignments

5. **1754301749659-CreateExamTables.ts** - Creates exam-related tables
   - `exams` - Exam definitions
   - `exam_instances` - Individual exam attempts
   - `exam_questions` - Exam question mappings
   - `exam_rubrics` - Exam grading rubrics

6. **1754301749660-CreateQuestionLibraryTable.ts** - Creates question management
   - `question_library` - Reusable question bank

7. **1754301749661-CreateResourcesAndCategoriesTables.ts** - Creates resource management
   - `categories` - Resource categories
   - `resources` - Learning resources (new table)
   - `attachments` - File attachments
   - `user_resource_interactions` - User resource usage tracking

8. **1754301749662-AddForeignKeysAndConstraints.ts** - Adds referential integrity
   - Foreign key constraints between all related tables
   - Ensures data consistency and relationships

## Running Migrations

### Prerequisites
1. Ensure PostgreSQL is running
2. Set up your environment variables (see `.env.example`)
3. Install dependencies: `npm install`

### Running All Migrations
```bash
npm run migration:run
```

### Running Specific Migration
```bash
npm run typeorm -- migration:run -d ./data-source.ts
```

### Generating New Migration
```bash
npm run migration:generate -- -n MigrationName
```

### Reverting Migrations
```bash
npm run typeorm -- migration:revert -d ./data-source.ts
```

## Database Schema Features

### UUID Primary Keys
All tables use UUID primary keys with `gen_random_uuid()` as the default value for better distribution and security.

### Timestamps
Most tables include `created_at` and `updated_at` timestamps for audit trails.

### Soft Deletes
Tables use `is_active` boolean flags for soft deletion instead of hard deletes.

### JSONB Fields
Several tables use PostgreSQL's JSONB type for flexible data storage:
- `custom_fields` in user profiles
- `config` in organizations
- `progress_details` in course progress
- `criteria` in exam rubrics

### Array Fields
Some tables use PostgreSQL arrays for efficient storage:
- `subscription_ids` in user profiles
- `tags` and `keywords` in resources

### Enums
Custom enum types are used for:
- `attachments_type_enum`
- `categories_type_enum`
- `resources_format_enum`
- `exams_examtype_enum`
- `exams_status_enum`
- `exam_category_enum`
- `question_library_difficultylevel_enum`
- `question_library_category_enum`

## Indexes

Comprehensive indexing is implemented for:
- Foreign key columns
- Frequently queried fields
- Search and filter operations
- Performance optimization

## Foreign Key Relationships

The migrations establish a complete relational structure:
- **Users** are the central entity with roles, permissions, and relationships
- **Organizations** contain users, courses, and resources
- **Courses** belong to organizations and have instructors
- **Resources** are categorized and accessible based on user permissions
- **Exams** are linked to courses with questions from the question library
- **Progress tracking** monitors user engagement across all content

## Data Integrity

- **CASCADE** deletes for dependent records
- **SET NULL** for optional relationships
- **NO ACTION** for critical relationships
- Proper constraint naming for easy identification

## Troubleshooting

### Common Issues

1. **Migration Already Applied**
   - Use `CREATE TABLE IF NOT EXISTS` to handle existing tables
   - Check migration status: `npm run typeorm -- migration:show -d ./data-source.ts`

2. **Foreign Key Violations**
   - Ensure tables are created in the correct order
   - Check that referenced tables exist before creating constraints

3. **Permission Issues**
   - Ensure database user has CREATE, ALTER, and DROP permissions
   - Check that the database exists and is accessible

### Rollback Strategy
Each migration includes a complete `down()` method for rollback. Use these in development, but be cautious in production.

## Development Workflow

1. **Create New Feature**: Add new tables/columns via migration
2. **Test Locally**: Run migrations on development database
3. **Review Changes**: Ensure schema matches requirements
4. **Deploy**: Run migrations on staging/production
5. **Monitor**: Watch for any issues in production

## Production Considerations

- **Backup First**: Always backup production database before running migrations
- **Test Rollback**: Verify rollback procedures work correctly
- **Downtime Planning**: Plan for potential downtime during schema changes
- **Monitoring**: Watch application logs during and after migration runs

## Support

For migration-related issues:
1. Check the migration logs
2. Verify database connectivity
3. Ensure all prerequisites are met
4. Review the specific migration file for any custom logic

## Notes

- All migrations use `IF NOT EXISTS` clauses for safety
- Indexes are created with `IF NOT EXISTS` to prevent conflicts
- Foreign key constraints use descriptive naming conventions
- The schema supports both single-tenant and multi-tenant deployments
