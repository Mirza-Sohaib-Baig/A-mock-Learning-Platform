# AI Module Setup Guide

## Quick Start

This guide will help you set up the AI module for OpenAI-powered question generation in your Stellar LMS backend.

## Prerequisites

1. **OpenAI API Key**: Get your API key from [OpenAI Platform](https://platform.openai.com/api-keys)
2. **Node.js**: Version 16 or higher
3. **NestJS**: Already configured in your project
4. **JWT Authentication**: Working authentication system

## Step 1: Install Dependencies

```bash
npm install @nestjs/throttler
```

## Step 2: Environment Configuration

Add the following environment variables to your `.env` file:

```bash
# OpenAI Configuration
OPENAI_API_KEY=your_openai_api_key_here
OPENAI_MODEL=gpt-4  # or gpt-3.5-turbo
OPENAI_MAX_TOKENS=2000
OPENAI_TEMPERATURE=0.7

# Rate Limiting
AI_RATE_LIMIT_REQUESTS_PER_MINUTE=10
AI_RATE_LIMIT_WINDOW_MS=60000

# Timeout Settings
AI_REQUEST_TIMEOUT_MS=30000
AI_MAX_QUESTIONS_PER_REQUEST=10
```

### Environment Variables Explained

| Variable | Required | Default | Description |
|----------|----------|---------|-------------|
| `OPENAI_API_KEY` | ✅ Yes | - | Your OpenAI API key |
| `OPENAI_MODEL` | ❌ No | `gpt-4` | Model to use (gpt-4, gpt-3.5-turbo) |
| `OPENAI_MAX_TOKENS` | ❌ No | `2000` | Maximum response tokens |
| `OPENAI_TEMPERATURE` | ❌ No | `0.7` | Creativity level (0-1) |
| `AI_REQUEST_TIMEOUT_MS` | ❌ No | `30000` | Request timeout in milliseconds |

## Step 3: Verify Module Integration

The AI module should already be integrated into your `app.module.ts`. Verify it looks like this:

```typescript
import { AiModule } from './modules/ai/ai.module';

@Module({
  imports: [
    // ... other modules
    AiModule, // AI Module
  ],
  // ... rest of configuration
})
export class AppModule {}
```

## Step 4: Test the Setup

### 1. Start Your Server

```bash
npm run start:dev
```

### 2. Test Health Check

```bash
curl -X GET "http://localhost:3000/ai/health" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

Expected response:
```json
{
  "status": "healthy",
  "openaiConfigured": true
}
```

### 3. Test Question Generation

```bash
curl -X POST "http://localhost:3000/ai/generate-questions" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "courseName": "CS101 - Introduction to Computer Science",
    "courseId": "550e8400-e29b-41d4-a716-446655440000",
    "questionType": "multiple_choice",
    "difficulty": "medium",
    "category": "programming",
    "numberOfQuestions": 2
  }'
```

## Step 5: Using the Test Script

1. **Install axios** (if not already installed):
```bash
npm install axios
```

2. **Update the test script**:
   - Open `test-ai-module.js`
   - Replace `your_test_jwt_token_here` with a valid JWT token

3. **Run the test**:
```bash
node test-ai-module.js
```

## Troubleshooting

### Common Issues

#### 1. "OpenAI API is not configured"

**Cause**: Missing or invalid `OPENAI_API_KEY`

**Solution**:
- Verify your API key is correct
- Check that the environment variable is loaded
- Restart your server after adding the key

#### 2. "Unauthorized" Error

**Cause**: Invalid or missing JWT token

**Solution**:
- Generate a valid JWT token
- Include it in the Authorization header
- Ensure the token hasn't expired

#### 3. "Rate limit exceeded"

**Cause**: Too many requests in a short time

**Solution**:
- Wait 60 seconds before making another request
- The limit is 10 requests per minute per user

#### 4. "Request timed out"

**Cause**: OpenAI API taking too long to respond

**Solution**:
- Check your internet connection
- Verify OpenAI service status
- Consider using a faster model (gpt-3.5-turbo)

#### 5. "OpenAI API request failed"

**Cause**: Various API issues

**Solution**:
- Check your API key permissions
- Verify your OpenAI account has credits
- Check OpenAI service status

### Debug Mode

Enable debug logging by setting the log level in your application:

```typescript
// In your main.ts or app configuration
import { Logger } from '@nestjs/common';

Logger.overrideLogger(['debug', 'log', 'warn', 'error']);
```

### Cost Monitoring

Monitor your OpenAI usage:

1. **Check OpenAI Dashboard**: Visit [OpenAI Usage](https://platform.openai.com/usage)
2. **Set Up Alerts**: Configure billing alerts in OpenAI
3. **Track Usage**: Monitor the logs for token usage

## Security Considerations

### 1. API Key Security

- Never commit your API key to version control
- Use environment variables
- Rotate keys regularly
- Use the minimum required permissions

### 2. Rate Limiting

- The module includes built-in rate limiting
- 10 requests per minute per user
- Consider adjusting based on your needs

### 3. Input Validation

- All inputs are validated
- Course names are sanitized
- UUID validation for course IDs

### 4. Error Handling

- Sensitive information is not exposed in error messages
- Comprehensive logging for debugging
- Graceful degradation on failures

## Performance Optimization

### 1. Model Selection

- **GPT-4**: Better quality, higher cost, slower
- **GPT-3.5-turbo**: Good quality, lower cost, faster

### 2. Token Optimization

- Efficient prompt design
- Structured JSON responses
- Appropriate max_tokens setting

### 3. Caching (Future Enhancement)

Consider implementing:
- Question caching
- Similar request detection
- Cache invalidation strategy

## Production Deployment

### 1. Environment Variables

Ensure all environment variables are set in production:

```bash
# Production .env
OPENAI_API_KEY=sk-prod-your-production-key
OPENAI_MODEL=gpt-4
OPENAI_MAX_TOKENS=2000
OPENAI_TEMPERATURE=0.7
AI_REQUEST_TIMEOUT_MS=30000
```

### 2. Monitoring

Set up monitoring for:
- Request volume
- Response times
- Error rates
- Cost tracking

### 3. Logging

Configure production logging:
- Structured logging
- Error tracking
- Performance monitoring

### 4. Health Checks

The health endpoint can be used for:
- Load balancer health checks
- Monitoring systems
- Automated testing

## API Documentation

Once your server is running, you can access the Swagger documentation:

```
http://localhost:3000/api
```

Look for the "AI Question Generation" section to see all available endpoints.

## Support

If you encounter issues:

1. Check the troubleshooting section above
2. Review the logs for detailed error messages
3. Verify your OpenAI API key and account status
4. Test with the provided test script
5. Check the comprehensive API documentation

## Next Steps

After successful setup:

1. **Integration**: Integrate with your frontend application
2. **Customization**: Adjust prompts for your specific needs
3. **Monitoring**: Set up usage monitoring and alerts
4. **Optimization**: Fine-tune parameters for your use case
5. **Enhancement**: Consider implementing caching and advanced features

---

**Need Help?** Check the main AI module documentation at `docs/ai-module-api.md` for detailed API reference and examples. 