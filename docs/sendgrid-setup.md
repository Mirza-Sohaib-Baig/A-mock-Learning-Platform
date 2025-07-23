# SendGrid Setup Guide

## Overview

This guide will help you set up SendGrid for sending emails in the LMS platform.

## Step 1: Create a SendGrid Account

1. Go to [SendGrid.com](https://sendgrid.com)
2. Sign up for a free account (100 emails/day free)
3. Verify your email address

## Step 2: Get Your API Key

1. **Navigate to Settings → API Keys**
2. **Click "Create API Key"**
3. **Choose "Full Access" or "Restricted Access"** (Full Access recommended for testing)
4. **Copy the API Key** (you won't see it again!)

## Step 3: Verify Your Sender Identity

### Option A: Single Sender Verification (Recommended for testing)

1. **Go to Settings → Sender Authentication**
2. **Click "Verify a Single Sender"**
3. **Fill in the form:**
   - From Name: Your Company Name
   - From Email: noreply@yourcompany.com
   - Company: Your Company
   - Address: Your Address
   - City: Your City
   - Country: Your Country
4. **Click "Create"**
5. **Check your email and click the verification link**

### Option B: Domain Authentication (Recommended for production)

1. **Go to Settings → Sender Authentication**
2. **Click "Authenticate Your Domain"**
3. **Enter your domain name**
4. **Follow the DNS setup instructions**

## Step 4: Configure Environment Variables

Add these to your `.env` file:

```env
# SendGrid Configuration
SENDGRID_API_KEY=SG.your_actual_api_key_here
SENDGRID_FROM_EMAIL=noreply@yourcompany.com
```

## Step 5: Test Email Functionality

### Test with the API endpoint:

```bash
curl -X GET 'http://localhost:3000/api/users/test-email?email=your-email@example.com' \
  -H 'Authorization: Bearer YOUR_JWT_TOKEN'
```

### Test by creating a user:

```bash
curl -X POST 'http://localhost:3000/api/users/admin' \
  -H 'Authorization: Bearer YOUR_JWT_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "fullName": "Test User",
    "email": "your-email@example.com",
    "roleId": "YOUR_ROLE_ID",
    "assignedTier": "basic"
  }'
```

## Troubleshooting

### Common Issues:

1. **"SENDGRID_API_KEY not found"**
   - Check your `.env` file
   - Restart your application after adding the key

2. **"Email sending failed"**
   - Verify your sender email is authenticated
   - Check SendGrid logs in your dashboard
   - Ensure the recipient email is valid

3. **"403 Forbidden"**
   - Your sender email might not be verified
   - Check SendGrid account status

4. **"Rate limit exceeded"**
   - Free accounts have 100 emails/day limit
   - Upgrade to paid plan for more

### Debug Steps:

1. **Check Application Logs:**
   ```bash
   # Look for email-related logs
   tail -f logs/combined.log | grep -i email
   ```

2. **Check SendGrid Dashboard:**
   - Go to Activity → Email Activity
   - Look for failed deliveries

3. **Test API Key:**
   ```bash
   curl -X POST https://api.sendgrid.com/v3/mail/send \
     -H "Authorization: Bearer YOUR_API_KEY" \
     -H "Content-Type: application/json" \
     -d '{
       "personalizations": [{"to": [{"email": "test@example.com"}]}],
       "from": {"email": "noreply@yourcompany.com"},
       "subject": "Test Email",
       "content": [{"type": "text/plain", "value": "Hello World!"}]
     }'
   ```

## Production Considerations

1. **Domain Authentication**: Use domain authentication instead of single sender
2. **API Key Security**: Use restricted API keys with minimal permissions
3. **Monitoring**: Set up SendGrid webhooks for delivery tracking
4. **Rate Limits**: Monitor your sending limits
5. **Bounce Handling**: Implement bounce handling logic

## SendGrid Dashboard Features

- **Email Activity**: Track all sent emails
- **Statistics**: View delivery rates, opens, clicks
- **Suppression Lists**: Manage bounced/unsubscribed emails
- **Webhooks**: Real-time delivery notifications
- **Templates**: Create reusable email templates

## Cost Information

- **Free Tier**: 100 emails/day
- **Essentials**: $14.95/month for 50k emails
- **Pro**: $89.95/month for 100k emails
- **Premier**: Custom pricing for high volume

## Security Best Practices

1. **Never commit API keys to version control**
2. **Use environment variables for configuration**
3. **Rotate API keys regularly**
4. **Monitor for unusual sending patterns**
5. **Implement proper error handling** 