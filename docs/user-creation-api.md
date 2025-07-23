# User Creation API Documentation

## Overview

This document describes the new admin user creation API that allows administrators to create users with the following features:

- **Full name processing**: Splits full name into first and last name
- **Username generation**: Automatically generates unique usernames
- **Password generation**: Creates secure random passwords
- **Email notifications**: Sends credentials via email
- **Role assignment**: Assigns specific roles to users
- **Tier assignment**: Sets subscription product names (tiers)
- **Additional fields**: Phone number, department, join date

## API Endpoint

### Create Admin User
```
POST /api/users/admin
```

**Authentication**: Requires JWT token with Admin role
**Content-Type**: `application/json`

### Request Payload

```json
{
  "fullName": "John Doe",
  "email": "john.doe@example.com",
  "phoneNumber": "+1234567890",
  "department": "Engineering",
  "joinDate": "2024-01-15",
  "roleId": "550e8400-e29b-41d4-a716-446655440000",
  "assignedTier": "premium"
}
```

### Field Descriptions

| Field | Type | Required | Description |
|-------|------|----------|-------------|
| `fullName` | string | Yes | Full name (will be split into first/last) |
| `email` | string | Yes | User's email address (must be unique) |
| `phoneNumber` | string | No | Phone number |
| `department` | string | No | Department name |
| `joinDate` | string | No | Join date in ISO format (YYYY-MM-DD) |
| `roleId` | UUID | Yes | Role ID to assign to the user |
| `assignedTier` | string | Yes | Subscription tier (basic/premium/enterprise/custom) |

### Response Format

```json
{
  "code": 201,
  "status": "success",
  "message": "Resource created successfully",
  "data": {
    "user": {
      "userId": "uuid",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john.doe@example.com",
      "username": "john_doe",
      "phoneNumber": "+1234567890",
      "department": "Engineering",
      "joinDate": "2024-01-15T00:00:00.000Z",
      "subscriptionProductNames": ["premium"],
      "roles": [...],
      "dateCreated": "2024-01-15T10:30:00.000Z"
    },
    "password": "generated_password"
  }
}
```

## Database Changes

### New Columns Added

The following columns have been added to the `lms_user` table:

1. **`phone_number`** (varchar(20), nullable)
   - Stores user's phone number
   - Indexed for faster lookups

2. **`department`** (varchar(100), nullable)
   - Stores user's department
   - Indexed for faster lookups

3. **`join_date`** (timestamp, nullable)
   - Stores user's join date
   - Defaults to current date if not provided

### Migration

Run the migration to add these columns:

```bash
# Option 1: Run the migration script
npx ts-node src/scripts/run-new-migration.ts

# Option 2: Manual SQL (if migration fails)
ALTER TABLE "lms_user" ADD COLUMN IF NOT EXISTS "phone_number" character varying(20);
ALTER TABLE "lms_user" ADD COLUMN IF NOT EXISTS "department" character varying(100);
ALTER TABLE "lms_user" ADD COLUMN IF NOT EXISTS "join_date" timestamp without time zone;
CREATE INDEX IF NOT EXISTS "IDX_lms_user_phone_number" ON "lms_user" ("phone_number");
CREATE INDEX IF NOT EXISTS "IDX_lms_user_department" ON "lms_user" ("department");
```

## Email Configuration

### Environment Variables

Add the following environment variables to your `.env` file:

```env
# SendGrid Configuration
SENDGRID_API_KEY=your_sendgrid_api_key_here
SENDGRID_FROM_EMAIL=noreply@yourcompany.com
```

### Email Service Features

- **SendGrid Integration**: Uses SendGrid for reliable email delivery
- **HTML Email Template**: Professional welcome email with credentials
- **Security Notice**: Warns users to change password after first login
- **Error Handling**: Email failures don't prevent user creation
- **Detailed Logging**: All email activities and errors are logged
- **Test Endpoint**: `/api/users/test-email` for testing email functionality

## Implementation Details

### 1. Username Generation

The system generates usernames using the following logic:

1. Clean names (remove special characters, spaces)
2. Combine with underscore: `firstName_lastName`
3. If underscore exists in names, use dot instead: `firstName.lastName`
4. Convert to lowercase
5. If username exists, append number: `username1`, `username2`, etc.

**Examples:**
- "John Doe" → "john_doe"
- "Mary Jane Smith" → "mary_janesmith"
- "O'Connor" → "oconnor" (special chars removed)

### 2. Password Generation

Passwords are generated with the following characteristics:

- **Length**: 12 characters (configurable)
- **Complexity**: Includes uppercase, lowercase, numbers, symbols
- **Security**: Ensures at least one character from each category
- **Randomization**: Shuffled for additional security

### 3. Name Processing

Full names are processed as follows:

1. **Trim whitespace**
2. **Split on spaces**: Handles multiple spaces correctly
3. **First part**: Becomes `firstName`
4. **Remaining parts**: Combined as `lastName`
5. **Edge cases**: Single names, empty names handled gracefully

### 4. Role Assignment

- Validates role ID exists in database
- Assigns role to user via many-to-many relationship
- Supports single role assignment per user

### 5. Tier Assignment

- Maps to `subscription_product_names` array
- Supports predefined tiers: basic, premium, enterprise, custom
- Validates tier value against allowed options

## Error Handling

### Common Error Responses

```json
// Email already exists
{
  "code": 409,
  "status": "error",
  "message": "Email already exists",
  "data": null
}

// Invalid role ID
{
  "code": 404,
  "status": "error", 
  "message": "Role with ID xxx not found",
  "data": null
}

// Invalid full name
{
  "code": 400,
  "status": "error",
  "message": "Full name must contain at least a first name",
  "data": null
}
```

## Testing

### Test Request

```bash
curl -X POST 'http://localhost:3000/api/users/admin' \
  -H 'Authorization: Bearer YOUR_JWT_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "fullName": "Jane Smith",
    "email": "jane.smith@example.com",
    "phoneNumber": "+1234567890",
    "department": "Marketing",
    "joinDate": "2024-01-15",
    "roleId": "550e8400-e29b-41d4-a716-446655440000",
    "assignedTier": "premium"
  }'
```

### Expected Response

```json
{
  "code": 201,
  "status": "success",
  "message": "Resource created successfully",
  "data": {
    "user": {
      "userId": "generated-uuid",
      "firstName": "Jane",
      "lastName": "Smith",
      "email": "jane.smith@example.com",
      "username": "jane_smith",
      "phoneNumber": "+1234567890",
      "department": "Marketing",
      "joinDate": "2024-01-15T00:00:00.000Z",
      "subscriptionProductNames": ["premium"],
      "roles": [...]
    },
    "password": "Kj9#mN2$pL5@"
  }
}
```

## Security Considerations

1. **Password Security**: Generated passwords are strong and random
2. **Email Security**: Credentials sent via secure email
3. **Access Control**: Only admin users can create accounts
4. **Input Validation**: All inputs are validated and sanitized
5. **Unique Constraints**: Email and username uniqueness enforced

## Files Created/Modified

### New Files
- `src/migrations/1752764032214-AddUserFields.ts`
- `src/modules/users/dto/create-user-admin.dto.ts`
- `src/modules/users/services/email.service.ts`
- `src/modules/users/services/user-utils.service.ts`
- `src/scripts/run-new-migration.ts`

### Modified Files
- `src/modules/users/entities/user.entity.ts`
- `src/modules/users/services/users.service.ts`
- `src/modules/users/controllers/users.controller.ts`
- `src/modules/users/users.module.ts`
- `src/app.module.ts`
- `package.json` (added nodemailer dependencies)

## Next Steps

1. **Run Migration**: Execute the database migration
2. **Configure Email**: Set up SMTP credentials in environment
3. **Test API**: Use the provided test request
4. **Monitor Logs**: Check email sending and user creation logs
5. **Customize**: Modify email template or validation rules as needed 