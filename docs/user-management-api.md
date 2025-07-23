# User Management API Documentation

This document provides comprehensive information about all user management APIs including cURL examples for testing.

## Base URL
```
http://localhost:3000/api/users
```

## Authentication
Most endpoints require JWT authentication. Include the token in the Authorization header:
```
Authorization: Bearer YOUR_JWT_TOKEN
```

## 1. Create User (Admin)

Creates a new user with automatically generated password and sends email notification.

### Endpoint
```
POST /api/users/admin
```

### Request Body
```json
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

### cURL Request
```bash
curl -X POST http://localhost:3000/api/users/admin \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "fullName": "John Doe",
    "email": "john.doe@example.com",
    "phoneNumber": "+1234567890",
    "department": "Engineering",
    "joinDate": "2024-01-15",
    "roleId": "45de93d3-3250-4891-813c-74047582b610",
    "assignedTier": "premium"
  }'
```

### Response
```json
{
  "status": "success",
  "message": "Admin user created successfully",
  "data": {
    "user": {
      "userId": "user-uuid",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john.doe@example.com",
      "username": "john.doe",
      "phoneNumber": "+1234567890",
      "department": "Engineering",
      "joinDate": "2024-01-15T00:00:00.000Z",
      "status": "active",
      "dateCreated": "2024-01-15T10:30:00.000Z"
    },
    "password": "GeneratedPassword123!"
  }
}
```

## 2. Get User Details

Retrieves detailed information about a specific user.

### Endpoint
```
GET /api/users/{userId}
```

### cURL Request
```bash
curl -X GET http://localhost:3000/api/users/user-uuid-here \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Response
```json
{
  "status": "success",
  "message": "User retrieved successfully",
  "data": {
    "userId": "user-uuid",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@example.com",
    "username": "john.doe",
    "phoneNumber": "+1234567890",
    "department": "Engineering",
    "joinDate": "2024-01-15T00:00:00.000Z",
    "status": "active",
    "dateCreated": "2024-01-15T10:30:00.000Z",
    "lastActive": "2024-01-15T12:00:00.000Z",
    "roles": [
      {
        "id": "role-uuid",
        "name": "Admin",
        "description": "Administrator role"
      }
    ]
  }
}
```

## 3. Update User

Updates user information (excluding password).

### Endpoint
```
PUT /api/users/{userId}
```

### Request Body
```json
{
  "fullName": "John Doe Updated",
  "email": "john.updated@example.com",
  "phoneNumber": "+1987654321",
  "department": "Product Management",
  "joinDate": "2024-02-01",
  "roleId": "role-uuid-here",
  "status": 1
}
```

### cURL Request
```bash
curl -X PUT http://localhost:3000/api/users/user-uuid-here \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "fullName": "John Doe Updated",
    "email": "john.updated@example.com",
    "phoneNumber": "+1987654321",
    "department": "Product Management",
    "joinDate": "2024-02-01",
    "roleId": "role-uuid-here",
    "status": 1
  }'
```

### Response
```json
{
  "status": "success",
  "message": "User updated successfully",
  "data": {
    "userId": "user-uuid",
    "firstName": "John Updated",
    "lastName": "Doe Updated",
    "email": "john.updated@example.com",
    "username": "john.doe",
    "phoneNumber": "+1987654321",
    "department": "Product Management",
    "joinDate": "2024-02-01T00:00:00.000Z",
    "status": "active",
    "dateCreated": "2024-01-15T10:30:00.000Z"
  }
}
```

## 4. Update User Status

Updates only the user's status (active/inactive).

### Endpoint
```
PATCH /api/users/{userId}/status
```

### Request Body
```json
{
  "status": 0
}
```

### cURL Request
```bash
curl -X PATCH http://localhost:3000/api/users/user-uuid-here/status \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "status": 0
  }'
```

### Response
```json
{
  "status": "success",
  "message": "User status updated successfully",
  "data": {
    "userId": "user-uuid",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@example.com",
    "username": "john.doe",
    "status": "inactive",
    "dateCreated": "2024-01-15T10:30:00.000Z"
  }
}
```

## 5. Delete User

Permanently deletes a user from the system.

### Endpoint
```
DELETE /api/users/{userId}
```

### cURL Request
```bash
curl -X DELETE http://localhost:3000/api/users/user-uuid-here \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Response
```json
{
  "status": "success",
  "message": "User deleted successfully",
  "data": null
}
```

## 6. Get All Users

Retrieves a paginated list of users with optional filtering.

### Endpoint
```
GET /api/users?page=1&limit=10&search=john&role=admin&domain=all
```

### Query Parameters
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `search` (optional): Search term for name, email, or username
- `role` (optional): Filter by role (default: 'all')
- `domain` (optional): Filter by domain (default: 'all')

### cURL Request
```bash
curl -X GET "http://localhost:3000/api/users?page=1&limit=10&search=john&role=admin" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Response
```json
{
  "status": "success",
  "message": "Users retrieved successfully",
  "data": {
    "items": [
      {
        "userId": "user-uuid-1",
        "firstName": "John",
        "lastName": "Doe",
        "email": "john.doe@example.com",
        "username": "john.doe",
        "status": "active",
        "department": "Engineering",
        "dateCreated": "2024-01-15T10:30:00.000Z"
      }
    ],
    "total": 1
  }
}
```

## 7. Get User by Email

Retrieves a user by their email address.

### Endpoint
```
GET /api/users/by-email/{email}
```

### cURL Request
```bash
curl -X GET http://localhost:3000/api/users/by-email/john.doe@example.com \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Response
```json
{
  "status": "success",
  "message": "User retrieved successfully",
  "data": {
    "userId": "user-uuid",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@example.com",
    "username": "john.doe",
    "status": "active",
    "department": "Engineering",
    "dateCreated": "2024-01-15T10:30:00.000Z"
  }
}
```

## 8. Get User by Username

Retrieves a user by their username.

### Endpoint
```
GET /api/users/by-username/{username}
```

### cURL Request
```bash
curl -X GET http://localhost:3000/api/users/by-username/john.doe \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Response
```json
{
  "status": "success",
  "message": "User retrieved successfully",
  "data": {
    "userId": "user-uuid",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@example.com",
    "username": "john.doe",
    "status": "active",
    "department": "Engineering",
    "dateCreated": "2024-01-15T10:30:00.000Z"
  }
}
```

## 9. Assign Roles to User

Assigns roles to a specific user.

### Endpoint
```
POST /api/users/{userId}/roles
```

### Request Body
```json
{
  "roleIds": ["role-uuid-1", "role-uuid-2"]
}
```

### cURL Request
```bash
curl -X POST http://localhost:3000/api/users/user-uuid-here/roles \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "roleIds": ["45de93d3-3250-4891-813c-74047582b610", "another-role-uuid"]
  }'
```

### Response
```json
{
  "status": "success",
  "message": "Roles assigned successfully",
  "data": {
    "userId": "user-uuid",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@example.com",
    "roles": [
      {
        "id": "role-uuid-1",
        "name": "Admin",
        "description": "Administrator role"
      },
      {
        "id": "role-uuid-2",
        "name": "User",
        "description": "Regular user role"
      }
    ]
  }
}
```

## 10. Remove Roles from User

Removes specific roles from a user.

### Endpoint
```
DELETE /api/users/{userId}/roles
```

### Request Body
```json
{
  "roleIds": ["role-uuid-1"]
}
```

### cURL Request
```bash
curl -X DELETE http://localhost:3000/api/users/user-uuid-here/roles \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "roleIds": ["45de93d3-3250-4891-813c-74047582b610"]
  }'
```

### Response
```json
{
  "status": "success",
  "message": "Roles removed successfully",
  "data": {
    "userId": "user-uuid",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@example.com",
    "roles": [
      {
        "id": "role-uuid-2",
        "name": "User",
        "description": "Regular user role"
      }
    ]
  }
}
```

## 11. Get User Roles

Retrieves all roles assigned to a user.

### Endpoint
```
GET /api/users/{userId}/roles
```

### cURL Request
```bash
curl -X GET http://localhost:3000/api/users/user-uuid-here/roles \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Response
```json
{
  "status": "success",
  "message": "User roles retrieved successfully",
  "data": [
    {
      "id": "role-uuid-1",
      "name": "Admin",
      "description": "Administrator role"
    },
    {
      "id": "role-uuid-2",
      "name": "User",
      "description": "Regular user role"
    }
  ]
}
```

## 12. Get User Permissions

Retrieves all permissions for a user (including role-based permissions).

### Endpoint
```
GET /api/users/{userId}/permissions
```

### cURL Request
```bash
curl -X GET http://localhost:3000/api/users/user-uuid-here/permissions \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Response
```json
{
  "status": "success",
  "message": "User permissions retrieved successfully",
  "data": {
    "permissions": [
      "users:create",
      "users:read",
      "users:update",
      "users:delete",
      "roles:read"
    ]
  }
}
```

## 13. Update User Last Active

Updates the user's last active timestamp.

### Endpoint
```
PATCH /api/users/{userId}/last-active
```

### cURL Request
```bash
curl -X PATCH http://localhost:3000/api/users/user-uuid-here/last-active \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Response
```json
{
  "status": "success",
  "message": "Last active updated successfully",
  "data": {
    "userId": "user-uuid",
    "firstName": "John",
    "lastName": "Doe",
    "email": "john.doe@example.com",
    "lastActive": "2024-01-15T14:30:00.000Z"
  }
}
```

## 14. Reset User Password

Generates a new password for a user and sends it via email.

### Endpoint
```
POST /api/users/{userId}/reset-password
```

### cURL Request
```bash
curl -X POST http://localhost:3000/api/users/user-uuid-here/reset-password \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

### Response
```json
{
  "status": "success",
  "message": "Password reset successfully",
  "data": {
    "user": {
      "userId": "user-uuid",
      "firstName": "John",
      "lastName": "Doe",
      "email": "john.doe@example.com",
      "username": "john.doe",
      "status": 1,
      "dateCreated": "2024-01-15T10:30:00.000Z"
    },
    "password": "GeneratedPassword123!"
  }
}
```

**Note:** The new password is automatically sent to the user's email address. Check your Mailtrap inbox to see the email.

## Error Responses

### 404 Not Found
```json
{
  "status": "error",
  "message": "User not found",
  "data": null
}
```

### 409 Conflict
```json
{
  "status": "error",
  "message": "Email already in use",
  "data": null
}
```

### 400 Bad Request
```json
{
  "status": "error",
  "message": "Validation failed",
  "data": {
    "errors": [
      "email must be an email",
      "status must be one of the following values: active, inactive"
    ]
  }
}
```

### 401 Unauthorized
```json
{
  "status": "error",
  "message": "Unauthorized",
  "data": null
}
```

## Testing Notes

1. **Replace `YOUR_JWT_TOKEN`** with a valid JWT token obtained from the login endpoint
2. **Replace `user-uuid-here`** with actual user UUIDs from your database
3. **Replace `role-uuid-here`** with actual role UUIDs from your database
4. **Test with Mailtrap** for email functionality - emails will be captured in your Mailtrap inbox
5. **Status values** are limited to: `1` (active) or `0` (inactive)

## Environment Setup

Make sure your `.env` file includes:
```env
EMAIL_PROVIDER=mailtrap
MAILTRAP_HOST=sandbox.smtp.mailtrap.io
MAILTRAP_PORT=2525
MAILTRAP_USERNAME=9fe917cf1a661d
MAILTRAP_PASSWORD=8aa9d3ce76ba0e
MAILTRAP_FROM_EMAIL=noreply@yourcompany.com
``` 