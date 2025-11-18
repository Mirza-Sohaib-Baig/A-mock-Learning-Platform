# Meeting Integration Setup Guide

This guide explains how to set up Zoom and Microsoft Teams integrations for events and webinars in the Stellar LMS backend.

## Overview

The system supports automatic meeting creation for:

- **Events** - Created via `POST /events`
- **Webinars** - Created via `POST /webinars`

Both support integration with:

- Zoom
- Microsoft Teams
- Custom meeting links (manual entry)

## Prerequisites

### Required Packages

Install the following npm packages:

```bash
npm install axios @microsoft/microsoft-graph-client @azure/identity
```

### Required Environment Variables

Add the following environment variables to your `.env` file:

## Zoom Integration

### 1. Create Zoom App

1. Go to [Zoom Marketplace](https://marketplace.zoom.us/)
2. Sign in with your Zoom account
3. Click "Develop" > "Build App"
4. Choose "Server-to-Server OAuth" app type
5. Fill in the app information:
   - App Name: "Stellar LMS Integration"
   - Company Name: Your company name
   - Developer Contact Information: Your email
6. Click "Create"

### 2. Configure App Credentials

1. In your app's "App Credentials" section, you'll find:
   - **Account ID** - Copy this value
   - **Client ID** - Copy this value
   - **Client Secret** - Copy this value (keep it secure!)

### 3. Activate the App

1. Go to the "Activation" tab
2. Toggle "Activate your app" to ON
3. The app is now ready to use

### 4. Add Environment Variables

Add to your `.env` file:

```env
# Zoom Integration
ZOOM_ACCOUNT_ID=your_account_id_here
ZOOM_CLIENT_ID=your_client_id_here
ZOOM_CLIENT_SECRET=your_client_secret_here
```

**Note:** The Zoom service uses Server-to-Server OAuth, which automatically handles token refresh. No manual token generation is required.

## Microsoft Teams Integration

### 1. Register Application in Azure AD

1. Go to [Azure Portal](https://portal.azure.com/)
2. Navigate to "Azure Active Directory" > "App registrations"
3. Click "New registration"
4. Enter a name (e.g., "Stellar LMS Teams Integration")
5. Select "Accounts in this organizational directory only" or "Accounts in any organizational directory"
6. Leave Redirect URI empty for now
7. Click "Register"

### 2. Configure API Permissions

1. In your app registration, go to "API permissions"
2. Click "Add a permission"
3. Select "Microsoft Graph"
4. Choose "Application permissions"
5. Add the following permissions:
   - `OnlineMeetings.ReadWrite.All` - Create and manage online meetings
   - `User.Read.All` - Read user profiles (if needed)
6. Click "Add permissions"
7. **Important**: Click "Grant admin consent" for your organization

### 3. Create Client Secret

1. Go to "Certificates & secrets"
2. Click "New client secret"
3. Add a description and set expiration
4. Click "Add"
5. **Copy the secret value immediately** (you won't be able to see it again)

### 4. Get Tenant ID and Client ID

1. From the app registration overview page, copy:
   - **Application (client) ID** - This is your Client ID
   - **Directory (tenant) ID** - This is your Tenant ID

### 5. Set Organizer Email

You need to specify which user account will be used to create Teams meetings. This should be a user in your Azure AD tenant with appropriate permissions.

### 6. Add Environment Variables

Add to your `.env` file:

```env
# Microsoft Teams Integration
MICROSOFT_TENANT_ID=your_tenant_id_here
MICROSOFT_CLIENT_ID=your_client_id_here
MICROSOFT_CLIENT_SECRET=your_client_secret_here
MICROSOFT_ORGANIZER_EMAIL=organizer@yourdomain.com
```

## Database Migration

Run the migration to add the new columns to the database:

```bash
npm run migration:generate -- src/migrations/AddMeetingPlatformFields
npm run migration:run
```

Or manually create the migration:

```typescript
// src/migrations/XXXXXX-AddMeetingPlatformFields.ts
import { MigrationInterface, QueryRunner } from 'typeorm';

export class AddMeetingPlatformFieldsXXXXXX implements MigrationInterface {
  public async up(queryRunner: QueryRunner): Promise<void> {
    // Add to events table
    await queryRunner.query(`
            ALTER TABLE "events"
            ADD COLUMN IF NOT EXISTS "meeting_id" VARCHAR(255),
            ADD COLUMN IF NOT EXISTS "meeting_passcode" VARCHAR(255),
            ADD COLUMN IF NOT EXISTS "meeting_platform" VARCHAR(50)
        `);

    // Add to webinars table
    await queryRunner.query(`
            ALTER TABLE "webinars"
            ADD COLUMN IF NOT EXISTS "meetingPlatform" VARCHAR(50)
        `);

    // Create enum type for meeting platform (if using PostgreSQL enum)
    await queryRunner.query(`
            DO $$ BEGIN
                CREATE TYPE "meeting_platform_enum" AS ENUM('zoom', 'microsoft_teams', 'custom');
            EXCEPTION
                WHEN duplicate_object THEN null;
            END $$;
        `);

    // Update columns to use enum (optional, if you want strict typing)
    // await queryRunner.query(`
    //     ALTER TABLE "events"
    //     ALTER COLUMN "meeting_platform" TYPE meeting_platform_enum USING meeting_platform::meeting_platform_enum
    // `);
  }

  public async down(queryRunner: QueryRunner): Promise<void> {
    await queryRunner.query(
      `ALTER TABLE "events" DROP COLUMN IF EXISTS "meeting_platform"`,
    );
    await queryRunner.query(
      `ALTER TABLE "events" DROP COLUMN IF EXISTS "meeting_passcode"`,
    );
    await queryRunner.query(
      `ALTER TABLE "events" DROP COLUMN IF EXISTS "meeting_id"`,
    );
    await queryRunner.query(
      `ALTER TABLE "webinars" DROP COLUMN IF EXISTS "meetingPlatform"`,
    );
  }
}
```

## Usage

### Creating an Event with Zoom

```bash
POST /events
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Team Meeting",
  "description": "Weekly team sync",
  "type": "webinar",
  "hostName": "John Doe",
  "hostRole": "instructor",
  "startTime": "2024-12-20T10:00:00Z",
  "endTime": "2024-12-20T11:00:00Z",
  "format": "online",
  "meetingPlatform": "zoom"
}
```

### Creating a Webinar with Microsoft Teams

```bash
POST /webinars
Authorization: Bearer <token>
Content-Type: application/json

{
  "title": "Product Demo",
  "description": "Quarterly product demonstration",
  "scheduledDate": "2024-12-20T14:00:00Z",
  "duration": 60,
  "instructorId": "uuid-here",
  "meetingPlatform": "microsoft_teams",
  "maxCapacity": 50
}
```

### Using Custom Meeting Link

If you don't specify a `meetingPlatform` or provide a `meetingLink`, you can manually enter a meeting link:

```json
{
  "title": "External Meeting",
  "meetingLink": "https://zoom.us/j/123456789",
  "meetingPlatform": "custom"
}
```

## API Endpoints

### Events

- `POST /events` - Create event (requires Admin, SuperAdmin, Instructor, or Editor role)
- `GET /events` - List events
- `GET /events/:id` - Get event details
- `PATCH /events/:id` - Update event
- `DELETE /events/:id` - Delete event

### Webinars

- `POST /webinars` - Create webinar (requires Admin, SuperAdmin, Instructor, or Editor role)
- `GET /webinars` - List all webinars
- `GET /webinars/:id` - Get webinar details
- `PATCH /webinars/:id` - Update webinar
- `DELETE /webinars/:id` - Delete webinar

## Troubleshooting

### Zoom Issues

1. **"Zoom integration is not configured"**
   - Check that all Zoom environment variables are set (ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, ZOOM_CLIENT_SECRET)
   - Verify the credentials are correct
   - Ensure the Zoom app is activated in Zoom Marketplace

2. **"Failed to create Zoom meeting"**
   - Check that the Zoom app has the necessary permissions
   - Verify the Account ID, Client ID, and Client Secret are correct
   - Check Zoom API quota limits in your Zoom account
   - Ensure the Server-to-Server OAuth app is properly configured

3. **"Failed to authenticate with Zoom"**
   - Verify your Account ID, Client ID, and Client Secret
   - Check that the app is activated in Zoom Marketplace
   - Ensure you're using Server-to-Server OAuth app type (not OAuth or JWT)

### Microsoft Teams Issues

1. **"Microsoft Teams integration is not configured"**
   - Verify all Microsoft environment variables are set
   - Check that admin consent has been granted for API permissions

2. **"Failed to create Microsoft Teams meeting"**
   - Verify the organizer email exists in Azure AD
   - Check that the app has `OnlineMeetings.ReadWrite.All` permission
   - Ensure admin consent has been granted

3. **"MICROSOFT_ORGANIZER_EMAIL is required"**
   - Set the `MICROSOFT_ORGANIZER_EMAIL` environment variable
   - Use an email address of a user in your Azure AD tenant

## Security Notes

1. **Never commit credentials to version control**
   - Add `.env` to `.gitignore`
   - Use environment variables or secret management services

2. **Rotate credentials regularly**
   - Zoom client secrets can be regenerated in Zoom Marketplace
   - Microsoft client secrets expire based on your configuration

3. **Use least privilege principle**
   - Only grant necessary API permissions
   - Use separate service accounts for production

4. **Monitor API usage**
   - Set up alerts for unusual activity
   - Monitor quota limits in both Zoom and Azure

## Support

For issues or questions:

- Check the logs for detailed error messages
- Verify all environment variables are correctly set
- Test the integration with a simple meeting creation first
- Refer to [Zoom API Documentation](https://marketplace.zoom.us/docs/api-reference/zoom-api)
- Refer to [Microsoft Graph API Documentation](https://docs.microsoft.com/en-us/graph/api/resources/onlinemeeting)
