# Email Configuration Guide

This application supports **Mailtrap** (for development/testing), **Brevo** (for staging), and **SendGrid** (for production) email providers. You can easily switch between them using environment variables.

## Configuration

### Environment Variables

Add these variables to your `.env` file:

#### For Mailtrap (Development/Testing - Default)
```env
# Email Provider (mailtrap, brevo, or sendgrid)
EMAIL_PROVIDER=mailtrap

# Mailtrap Configuration
MAILTRAP_HOST=sandbox.smtp.mailtrap.io
MAILTRAP_PORT=2525
MAILTRAP_USERNAME=9fe917cf1a661d
MAILTRAP_PASSWORD=8aa9d3ce76ba0e
MAILTRAP_FROM_EMAIL=noreply@yourcompany.com
```

#### For Brevo (Staging)
```env
# Email Provider (mailtrap, brevo, or sendgrid)
EMAIL_PROVIDER=brevo

# Brevo Configuration
BREVO_HOST=smtp-relay.brevo.com
BREVO_PORT=587
BREVO_USERNAME=your_brevo_username
BREVO_PASSWORD=your_brevo_password
BREVO_FROM_EMAIL=your_verified_sender@yourdomain.com
```

#### For SendGrid (Production)
```env
# Email Provider (mailtrap, brevo, or sendgrid)
EMAIL_PROVIDER=sendgrid

# SendGrid Configuration
SENDGRID_API_KEY=your_sendgrid_api_key_here
SENDGRID_FROM_EMAIL=your_verified_sender@yourdomain.com
```

## Switching Between Providers

### To use Mailtrap (Development/Testing)
```env
EMAIL_PROVIDER=mailtrap
```

### To use Brevo (Staging)
```env
EMAIL_PROVIDER=brevo
```

### To use SendGrid (Production)
```env
EMAIL_PROVIDER=sendgrid
```

## Testing Email Functionality

### 1. Test Email Endpoint (No Auth Required)
```
GET http://localhost:3000/api/users/test-email-simple?email=your-email@example.com
```

### 2. Test Email Endpoint (Auth Required)
```
GET http://localhost:3000/api/users/test-email?email=your-email@example.com
```
*Requires JWT token with Admin role*

### 3. Create User with Email
```
POST http://localhost:3000/api/users/admin
Content-Type: application/json

{
  "fullName": "John Doe",
  "email": "john.doe@example.com",
  "phoneNumber": "+1234567890",
  "department": "Engineering",
  "joinDate": "2024-01-15",
  "roleId": "role-uuid-here",
  "assignedTier": "premium"
}
```

## Mailtrap Setup

1. Go to [Mailtrap.io](https://mailtrap.io)
2. Create a free account
3. Go to your Inboxes
4. Click on "SMTP Settings"
5. Select "Show Credentials"
6. Copy the credentials to your `.env` file

### Mailtrap Credentials (Example)
- **Host**: `sandbox.smtp.mailtrap.io`
- **Port**: `2525`
- **Username**: `9fe917cf1a661d`
- **Password**: `8aa9d3ce76ba0e`

## Brevo Setup

1. Go to [Brevo.com](https://www.brevo.com)
2. Create an account
3. Go to Settings → SMTP & API
4. Navigate to SMTP settings
5. Copy your SMTP credentials:
   - **Host**: `smtp-relay.brevo.com`
   - **Port**: `587`
   - **Username**: Your Brevo login email
   - **Password**: Your Brevo SMTP key (not your account password)
6. Verify your sender email address
7. Add credentials to your `.env` file

### Brevo Requirements
- **SMTP Key**: Use your Brevo SMTP key, not your account password
- **From Email**: Must be verified in Brevo dashboard
- **Sender Verification**: Required for production use

## SendGrid Setup

1. Go to [SendGrid.com](https://sendgrid.com)
2. Create an account
3. Go to Settings → API Keys
4. Create a new API Key
5. Verify your sender email address
6. Add credentials to your `.env` file

### SendGrid Requirements
- **API Key**: Must start with `SG.`
- **From Email**: Must be verified in SendGrid dashboard
- **Sender Verification**: Required for production use

## Email Templates

The application uses HTML email templates for:
- User account creation with credentials
- Welcome messages
- Password notifications

## Troubleshooting

### Common Issues

1. **Mailtrap emails not received**
   - Check Mailtrap inbox
   - Verify credentials in `.env`
   - Check application logs

2. **Brevo emails not sent**
   - Verify SMTP credentials are correct
   - Ensure sender email is verified in Brevo dashboard
   - Check that you're using SMTP key, not account password
   - Check Brevo dashboard for errors

3. **SendGrid emails not sent**
   - Verify API key format (starts with `SG.`)
   - Ensure sender email is verified
   - Check SendGrid dashboard for errors

4. **Email service not initialized**
   - Check `EMAIL_PROVIDER` environment variable
   - Verify all required credentials are set
   - Check application startup logs

### Log Messages

Look for these log messages in your application:

**Successful Initialization:**
```
🔧 Initializing email service with provider: mailtrap
🔧 Initializing Mailtrap...
🔧 Host: sandbox.smtp.mailtrap.io:2525
🔧 Username: 9fe917cf1a661d
✅ Mailtrap initialized successfully

🔧 Initializing email service with provider: brevo
🔧 Initializing Brevo...
🔧 Host: smtp-relay.brevo.com:587
🔧 Username: your-email@domain.com
✅ Brevo initialized successfully
```

**Successful Email Send:**
```
📧 Starting email send process for: user@example.com
📧 Using provider: mailtrap
📧 Sending email via Mailtrap to: user@example.com
✅ Email sent successfully to user@example.com
📧 Message ID: <message-id>
📧 Preview URL: https://mailtrap.io/inboxes/...

📧 Starting email send process for: user@example.com
📧 Using provider: brevo
📧 Sending email via Brevo to: user@example.com
✅ Email sent successfully to user@example.com
📧 Message ID: <message-id>
```

## Security Notes

- Never commit API keys or passwords to version control
- Use environment variables for all sensitive configuration
- Regularly rotate API keys and passwords
- Monitor email sending logs for suspicious activity 