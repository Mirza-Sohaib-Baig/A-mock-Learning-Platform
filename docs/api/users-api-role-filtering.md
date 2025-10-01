# Users API - Role Filtering Guide

## Overview
The Users API supports filtering users by their roles. You can filter by a single role or multiple roles using comma-separated values.

## Endpoint
```
GET /api/users
```

## Role Filtering Parameters

### Single Role Filtering
Filter users by a single role:
```
GET /api/users?role=student
GET /api/users?role=learner
GET /api/users?role=admin
```

### Multiple Role Filtering
Filter users by multiple roles using comma-separated values:
```
GET /api/users?role=student,learner
GET /api/users?role=admin,editor,viewer
```

## Available Roles

Based on the Role enum, the following roles are available:
- `user` - Basic user role
- `admin` - Administrator role
- `editor` - Editor role
- `viewer` - Viewer role
- `learner` - Learner role
- `student` - Student role (alias for learner)
- `Student` - Uppercase version for compatibility

## Examples

### Get All Students and Learners
```bash
curl "http://localhost:4000/api/users?role=student,learner&page=1&limit=10"
```

### Get All Admins and Editors
```bash
curl "http://localhost:4000/api/users?role=admin,editor&page=1&limit=10"
```

### Get All Users (No Role Filter)
```bash
curl "http://localhost:4000/api/users?role=all&page=1&limit=10"
```

## Complete Query Parameters

| Parameter | Type | Required | Description | Example |
|-----------|------|----------|-------------|---------|
| `page` | number | No | Page number (default: 1) | `1` |
| `limit` | number | No | Items per page (default: 10) | `10` |
| `search` | string | No | Search term for name/email | `john` |
| `role` | string | No | Role filter (comma-separated for multiple) | `student,learner` |
| `domain` | string | No | Domain filter | `company.com` |

## Response Format

```json
{
  "items": [
    {
      "userId": "123e4567-e89b-12d3-a456-426614174000",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john.doe@example.com",
      "roles": [
        {
          "id": "role-123",
          "name": "student",
          "description": "Student role",
          "status": true
        }
      ],
      "dateCreated": "2024-01-01T00:00:00.000Z"
    }
  ],
  "total": 1
}
```

## Implementation Notes

### Database Query
The API uses TypeORM's `IN` operator for multiple role filtering:
```sql
WHERE LOWER(roles.name) IN ('student', 'learner')
```

### Case Insensitive
Role filtering is case-insensitive, so `student`, `Student`, and `STUDENT` all work the same way.

### Role Relationships
Users can have multiple roles, and the API will return users who have ANY of the specified roles.

## Troubleshooting

### No Results Returned
If you're getting no results, check:
1. **Role Names**: Ensure the role names exist in the database
2. **Case Sensitivity**: Use lowercase role names
3. **Comma Separation**: Use commas without spaces: `student,learner` (not `student, learner`)
4. **User Permissions**: Ensure you have admin access to view users

### Common Issues
- **Spaces in Role List**: `student, learner` won't work, use `student,learner`
- **Non-existent Roles**: Check that roles exist in the `role` table
- **User-Role Relationships**: Ensure users are properly assigned to roles in the `user_roles` table

## Related Endpoints

- `GET /api/users/by-role/:role` - Get users by specific role (single role only)
- `GET /api/users/quick-stats` - Get user statistics by role
