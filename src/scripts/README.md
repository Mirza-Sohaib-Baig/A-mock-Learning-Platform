# Database Seeding Scripts

This directory contains scripts for seeding the database with initial data.

## Available Scripts

### 1. `seed-admin.ts` - Admin User Only
Creates a single admin user with admin role and permissions.

**Usage:**
```bash
npm run seed:admin
```

**What it creates:**
- Admin role (if it doesn't exist)
- Comprehensive permissions for admin role
- Super admin user with email: `superadmin@nebula.com`

### 2. `seed-system.ts` - Complete System Setup
Creates the entire system structure with all roles, permissions, and an admin user.

**Usage:**
```bash
npm run seed:system
```

**What it creates:**
- All system permissions (User, Role, Permission, Course, Exam, Resource, Question, AI, System)
- Complete role hierarchy:
  - **Admin**: Full system access
  - **Editor**: Content management permissions
  - **Viewer**: Read-only access
  - **Learner**: Basic course access
- Super admin user with admin role

### 3. `seed-profile-questions.ts` - Onboarding Questions Setup
Creates the default onboarding questions for user profile completion.

**Usage:**
```bash
npm run seed:profile-questions
```

**What it creates:**
- Experience Level question (Beginner, Intermediate, Advanced, Expert)
- Education Level question (High School, Associates, Bachelors, Masters)
- Learning Preferences question (Visual, Auditory, Kinesthetic, Text-based)

## Prerequisites

1. **Database**: PostgreSQL database must be running and accessible
2. **Environment Variables**: Set up your `.env` file with database credentials
3. **Migrations**: Run database migrations first to create tables

## Environment Variables Required

```bash
DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=your_password
DB_NAME=nebula_lms
```

## Running the Scripts

### Option 1: Using npm scripts
```bash
# Seed just admin user
npm run seed:admin

# Seed entire system
npm run seed:system

# Seed profile questions
npm run seed:profile-questions
```

### Option 2: Direct execution
```bash
# Seed just admin user
npx ts-node src/scripts/seed-admin.ts

# Seed entire system
npx ts-node src/scripts/seed-system.ts

# Seed profile questions
npx ts-node src/scripts/seed-profile-questions.ts
```

## Default Admin Credentials

After running either script, you'll have an admin user with these credentials:

- **Email**: `superadmin@nebula.com`
- **Username**: `superadmin`
- **Password**: `test12345`

⚠️ **Important**: Change the default password in production!

## Troubleshooting

### Common Issues

1. **Database Connection Error**
   - Check your `.env` file has correct database credentials
   - Ensure PostgreSQL is running
   - Verify database exists

2. **Permission Denied**
   - Ensure database user has CREATE, INSERT, UPDATE permissions
   - Check if tables exist (run migrations first)

3. **Entity Not Found**
   - Make sure all required entities are imported in the script
   - Check entity paths are correct

### Logs

Both scripts provide detailed logging:
- ✅ Success messages
- ℹ️ Information messages (already exists)
- ❌ Error messages
- 🔌 Connection status

## Customization

You can modify the scripts to:
- Add more roles or permissions
- Change default user credentials
- Add additional seed data
- Modify permission assignments

## Security Notes

- Default passwords are for development only
- Change all default credentials in production
- Review permissions carefully before deployment
- Consider using environment variables for sensitive data 