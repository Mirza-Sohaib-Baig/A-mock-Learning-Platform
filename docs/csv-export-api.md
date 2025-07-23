# CSV Export API Documentation

## Overview

The CSV Export API allows administrators to export user data in CSV format. This feature supports exporting specific users by their IDs or all users in the system.

## Endpoint

### POST `/users/export-csv`

Export users to CSV file format.

**Authentication**: Required (JWT Bearer Token)
**Authorization**: Admin role required
**Content-Type**: `application/json`

## Request Body

The request body accepts one of two formats:

### Option 1: Export Specific Users by IDs

```json
{
  "userIds": ["user-id-1", "user-id-2", "user-id-3"]
}
```

### Option 2: Export All Users

```json
{
  "all": "all"
}
```

## Response

**Content-Type**: `text/csv`
**Content-Disposition**: `attachment; filename="users_export_YYYY-MM-DD.csv"`

The response is a downloadable CSV file containing user data.

## CSV File Structure

The exported CSV file includes the following columns:

| Column | Description | Example |
|--------|-------------|---------|
| User ID | Unique user identifier | `550e8400-e29b-41d4-a716-446655440000` |
| First Name | User's first name | `John` |
| Last Name | User's last name | `Doe` |
| Email | User's email address | `john.doe@example.com` |
| Username | User's username | `john.doe` |
| Phone Number | User's phone number | `+1234567890` |
| Department | User's department | `Engineering` |
| Join Date | Date user joined | `2024-01-15` |
| Status | User status (1=active, 0=inactive) | `1` |
| Roles | User roles (semicolon-separated) | `admin; moderator` |
| Permissions | User permissions (semicolon-separated) | `users:read; users:write` |
| Last Active | Last active timestamp | `2024-01-20` |
| Date Created | Account creation date | `2024-01-15` |
| Subscription Product Names | Subscription tiers (semicolon-separated) | `premium; basic` |
| Stripe Customer ID | Stripe customer identifier | `cus_1234567890` |
| Stripe Subscription ID | Stripe subscription identifier | `sub_1234567890` |
| Stripe Subscription Expiration | Subscription expiration date | `2024-12-31` |

## Example Usage

### cURL Examples

#### Export Specific Users

```bash
curl -X POST "http://localhost:3000/users/export-csv" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "userIds": ["user-id-1", "user-id-2", "user-id-3"]
  }' \
  --output users_export.csv
```

#### Export All Users

```bash
curl -X POST "http://localhost:3000/users/export-csv" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "all": "all"
  }' \
  --output all_users_export.csv
```

### JavaScript/Fetch Example

```javascript
// Export specific users
const exportSpecificUsers = async (userIds) => {
  const response = await fetch('/users/export-csv', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ userIds })
  });

  if (response.ok) {
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'users_export.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  }
};

// Export all users
const exportAllUsers = async () => {
  const response = await fetch('/users/export-csv', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ all: 'all' })
  });

  if (response.ok) {
    const blob = await response.blob();
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'all_users_export.csv';
    a.click();
    window.URL.revokeObjectURL(url);
  }
};
```

## Error Responses

### 400 Bad Request

```json
{
  "statusCode": 400,
  "message": "Either userIds array or \"all\" parameter must be provided",
  "error": "Bad Request"
}
```

**Cause**: Invalid request body - missing required parameters.

### 401 Unauthorized

```json
{
  "statusCode": 401,
  "message": "Unauthorized",
  "error": "Unauthorized"
}
```

**Cause**: Missing or invalid JWT token.

### 403 Forbidden

```json
{
  "statusCode": 403,
  "message": "Forbidden resource",
  "error": "Forbidden"
}
```

**Cause**: User doesn't have admin role.

### 404 Not Found

```json
{
  "statusCode": 404,
  "message": "No users found for export",
  "error": "Not Found"
}
```

**Cause**: No users found matching the provided criteria.

### 500 Internal Server Error

```json
{
  "statusCode": 500,
  "message": "Failed to export users CSV",
  "error": "Internal Server Error"
}
```

**Cause**: Server error during CSV generation.

## Features

### Data Validation

- Validates that either `userIds` array or `all` parameter is provided
- Handles missing user IDs gracefully (logs warning for non-existent users)
- Validates user permissions and roles

### CSV Formatting

- Properly escapes CSV values containing commas, quotes, and newlines
- Uses semicolon separation for array values (roles, permissions, subscription products)
- Formats dates in YYYY-MM-DD format
- Handles null/undefined values gracefully

### Security

- Requires authentication and admin authorization
- Validates input parameters
- Sanitizes output data
- Logs export activities for audit purposes

### Performance

- Efficient database queries with proper relations loading
- Streaming response for large datasets
- Optimized CSV generation

## Implementation Details

### Service Layer (`UsersService`)

```typescript
async exportUsersCsv(exportDto: ExportUsersCsvDto): Promise<{ csvContent: string; filename: string }>
```

- Handles business logic for user data retrieval
- Generates CSV content with proper formatting
- Creates timestamped filename
- Handles error cases and validation

### Controller Layer (`UsersController`)

```typescript
async exportUsersCsv(@Body() exportDto: ExportUsersCsvDto, @Res() res: Response): Promise<void>
```

- Validates request body using DTO
- Sets appropriate HTTP headers for file download
- Streams CSV content to response
- Handles authentication and authorization

### DTO Validation (`ExportUsersCsvDto`)

```typescript
export class ExportUsersCsvDto {
  @IsOptional()
  @IsArray()
  @IsString({ each: true })
  userIds?: string[];

  @IsOptional()
  @IsString()
  all?: string;
}
```

- Validates input parameters
- Ensures either `userIds` or `all` is provided
- Provides Swagger documentation

## Testing

The CSV export functionality includes comprehensive tests:

- **Controller Tests**: HTTP request/response handling
- **Service Tests**: Business logic and CSV generation
- **Error Handling**: Invalid parameters and edge cases
- **CSV Formatting**: Proper escaping and formatting

### Running Tests

```bash
# Run all tests
npm run test:unit

# Run specific CSV export tests
cd test
npx jest --config jest-unit-only.json modules/users/users.service.spec.ts
```

## Best Practices

1. **Use for Specific Users**: When you need data for a limited set of users
2. **Use for All Users**: When you need a complete user database export
3. **Handle Large Datasets**: Consider pagination for very large user bases
4. **Secure Access**: Ensure only authorized administrators can access this endpoint
5. **Monitor Usage**: Log export activities for audit purposes

## Limitations

- Maximum file size depends on server configuration
- Large exports may take time to generate
- CSV format has limitations for complex data structures
- Requires admin privileges

## Future Enhancements

- **Filtering Options**: Add date range, status, role filters
- **Custom Columns**: Allow selection of specific columns
- **Multiple Formats**: Support Excel, JSON, XML formats
- **Async Processing**: Background job processing for large exports
- **Compression**: Gzip compression for large files 