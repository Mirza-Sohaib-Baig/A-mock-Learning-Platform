# Meeting Integration Setup Guide

This guide explains how to set up Google Meet and Microsoft Teams integrations for events and webinars in the Stellar LMS backend.

## Overview

The system supports automatic meeting creation for:
- **Events** - Created via `POST /events`
- **Webinars** - Created via `POST /webinars`

Both support integration with:
- Google Meet
- Microsoft Teams
- Custom meeting links (manual entry)

## Prerequisites

### Required Packages

Install the following npm packages:

```bash
npm install googleapis @microsoft/microsoft-graph-client @azure/identity
```

### Required Environment Variables

Add the following environment variables to your `.env` file:

## Google Meet Integration

### 1. Create Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Create a new project or select an existing one
3. Enable the **Google Calendar API**:
   - Navigate to "APIs & Services" > "Library"
   - Search for "Google Calendar API"
   - Click "Enable"

### 2. Create OAuth 2.0 Credentials

1. Go to "APIs & Services" > "Credentials"
2. Click "Create Credentials" > "OAuth client ID"
3. Choose "Web application" as the application type
4. Add authorized redirect URIs:
   - For local development: `http://localhost:3000/auth/google/callback`
   - For production: `https://yourdomain.com/auth/google/callback`
5. Save the **Client ID** and **Client Secret**

### 3. Generate Refresh Token

You need to obtain a refresh token for server-to-server authentication:

#### Option A: Using OAuth 2.0 Playground (Recommended)

1. Go to [OAuth 2.0 Playground](https://developers.google.com/oauthplayground/)
2. Click the gear icon (⚙️) in the top right
3. Check "Use your own OAuth credentials"
4. Enter your Client ID and Client Secret
5. In the left panel, find "Calendar API v3"
6. Select the following scopes:
   - `https://www.googleapis.com/auth/calendar`
   - `https://www.googleapis.com/auth/calendar.events`
7. Click "Authorize APIs"
8. Sign in with the Google account you want to use for creating meetings
9. Click "Exchange authorization code for tokens"
10. Copy the **Refresh Token**

#### Option B: Using Node.js Script

Create a script to generate the refresh token:

```javascript
const { google } = require('googleapis');
const readline = require('readline');

const oauth2Client = new google.auth.OAuth2(
  'YOUR_CLIENT_ID',
  'YOUR_CLIENT_SECRET',
  'http://localhost:3000/auth/google/callback'
);

const scopes = [
  'https://www.googleapis.com/auth/calendar',
  'https://www.googleapis.com/auth/calendar.events'
];

const authUrl = oauth2Client.generateAuthUrl({
  access_type: 'offline',
  scope: scopes,
});

console.log('Authorize this app by visiting this url:', authUrl);

const rl = readline.createInterface({
  input: process.stdin,
  output: process.stdout,
});

rl.question('Enter the code from that page here: ', (code) => {
  oauth2Client.getToken(code, (err, token) => {
    if (err) return console.error('Error retrieving access token', err);
    console.log('Refresh Token:', token.refresh_token);
    rl.close();
  });
});
```

### 4. Add Environment Variables

Add to your `.env` file:

```env
# Google Meet Integration
GOOGLE_CLIENT_ID=your_client_id_here
GOOGLE_CLIENT_SECRET=your_client_secret_here
GOOGLE_REDIRECT_URI=http://localhost:3000/auth/google/callback
GOOGLE_REFRESH_TOKEN=your_refresh_token_here
```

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
import { MigrationInterface, QueryRunner } from "typeorm";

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
                CREATE TYPE "meeting_platform_enum" AS ENUM('google_meet', 'microsoft_teams', 'zoom', 'custom');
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
        await queryRunner.query(`ALTER TABLE "events" DROP COLUMN IF EXISTS "meeting_platform"`);
        await queryRunner.query(`ALTER TABLE "events" DROP COLUMN IF EXISTS "meeting_passcode"`);
        await queryRunner.query(`ALTER TABLE "events" DROP COLUMN IF EXISTS "meeting_id"`);
        await queryRunner.query(`ALTER TABLE "webinars" DROP COLUMN IF EXISTS "meetingPlatform"`);
    }
}
```

## Usage

### Creating an Event with Google Meet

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
  "meetingPlatform": "google_meet"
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

### Google Meet Issues

1. **"Google Meet integration is not configured"**
   - Check that all Google environment variables are set
   - Verify the refresh token is valid
   - Ensure Google Calendar API is enabled

2. **"Failed to create Google Meet"**
   - Check that the refresh token hasn't expired
   - Verify the OAuth scopes include calendar permissions
   - Check Google Cloud Console for API quota limits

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
   - Google refresh tokens can be revoked
   - Microsoft client secrets expire based on your configuration

3. **Use least privilege principle**
   - Only grant necessary API permissions
   - Use separate service accounts for production

4. **Monitor API usage**
   - Set up alerts for unusual activity
   - Monitor quota limits in both Google Cloud and Azure

## Support

For issues or questions:
- Check the logs for detailed error messages
- Verify all environment variables are correctly set
- Test the integration with a simple meeting creation first


