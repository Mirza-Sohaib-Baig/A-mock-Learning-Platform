# B2B Tenant System API Documentation

## Overview

The B2B Tenant System provides a multi-tenant architecture where:
- **SuperAdmin**: System owner who can create and manage organizations and their admins
- **Organization Admins**: Admins within each organization who manage their organization's data
- **Organization Users**: Regular users within organizations

## Architecture

### User Hierarchy
```
SuperAdmin (System Owner)
├── Organization 1
│   ├── Organization Admin 1
│   ├── Organization Admin 2
│   └── Organization Users
├── Organization 2
│   ├── Organization Admin 1
│   └── Organization Users
└── ...
```

### Data Isolation
- Each organization has isolated data (courses, users, resources, etc.)
- SuperAdmin can see all data across all organizations
- Organization admins can only see data within their organization
- Regular users can only see their own data

## API Endpoints

### Authentication
All endpoints require JWT authentication. Include the token in the Authorization header:
```
Authorization: Bearer <your-jwt-token>
```

### SuperAdmin Endpoints

#### 1. Organization Management

##### Create Organization
```http
POST /organizations
Content-Type: application/json

{
  "name": "Acme Corporation",
  "address": "123 Business St, City, State",
  "email": "contact@acme.com",
  "logoUrl": "https://example.com/logo.png",
  "description": "Leading provider of innovative solutions",
  "phoneNumber": "+1-555-0123",
  "website": "https://acme.com",
  "config": {
    "theme": "corporate",
    "features": ["analytics", "custom_branding"]
  }
}
```

**Response:**
```json
{
  "organizationId": "uuid",
  "name": "Acme Corporation",
  "address": "123 Business St, City, State",
  "email": "contact@acme.com",
  "logoUrl": "https://example.com/logo.png",
  "description": "Leading provider of innovative solutions",
  "phoneNumber": "+1-555-0123",
  "website": "https://acme.com",
  "status": "active",
  "config": {
    "theme": "corporate",
    "features": ["analytics", "custom_branding"]
  },
  "createdAt": "2024-01-15T10:30:00Z",
  "updatedAt": "2024-01-15T10:30:00Z"
}
```

##### Get All Organizations
```http
GET /organizations?page=1&limit=10&search=acme
```

**Response:**
```json
{
  "organizations": [
    {
      "organizationId": "uuid",
      "name": "Acme Corporation",
      "email": "contact@acme.com",
      "status": "active",
      "createdAt": "2024-01-15T10:30:00Z"
    }
  ],
  "total": 25,
  "page": 1,
  "limit": 10,
  "totalPages": 3
}
```

##### Get Organization by ID
```http
GET /organizations/{organizationId}
```

##### Update Organization
```http
PATCH /organizations/{organizationId}
Content-Type: application/json

{
  "name": "Updated Organization Name",
  "status": "active"
}
```

##### Delete Organization
```http
DELETE /organizations/{organizationId}
```

#### 2. Organization Admin Management

##### Create Organization Admin
```http
POST /organizations/admins
Content-Type: application/json

{
  "email": "admin@acme.com",
  "firstName": "John",
  "lastName": "Doe",
  "username": "johndoe",
  "password": "SecurePassword123!",
  "organizationId": "uuid-of-organization",
  "role": "admin",
  "isAdmin": true
}
```

**Response:**
```json
{
  "user": {
    "userId": "uuid",
    "email": "admin@acme.com",
    "username": "johndoe",
    "firstName": "John",
    "lastName": "Doe",
    "status": 1
  },
  "userOrganization": {
    "userOrgId": "uuid",
    "userId": "uuid",
    "organizationId": "uuid-of-organization",
    "isAdmin": true,
    "role": "admin",
    "status": "active"
  },
  "password": "SecurePassword123!"
}
```

##### Get All Organization Admins
```http
GET /organizations/admins?page=1&limit=10&search=john&organizationId=uuid
```

**Response:**
```json
{
  "admins": [
    {
      "userId": "uuid",
      "firstName": "John",
      "lastName": "Doe",
      "email": "admin@acme.com",
      "username": "johndoe",
      "organizationId": "uuid",
      "organizationName": "Acme Corporation",
      "role": "admin",
      "isAdmin": true,
      "status": "active",
      "createdAt": "2024-01-15T10:30:00Z",
      "updatedAt": "2024-01-15T10:30:00Z"
    }
  ],
  "total": 15,
  "page": 1,
  "limit": 10,
  "totalPages": 2
}
```

##### Update Organization Admin
```http
PATCH /organizations/admins/{userId}/{organizationId}
Content-Type: application/json

{
  "role": "editor",
  "isAdmin": false,
  "status": "inactive"
}
```

##### Remove Organization Admin
```http
DELETE /organizations/admins/{userId}/{organizationId}
```

## Role-Based Access Control

### SuperAdmin Role
- **Access Level**: Full system access
- **Can Do**:
  - Create, read, update, delete organizations
  - Create, read, update, delete organization admins
  - View all data across all organizations
  - Manage system-wide settings

### Organization Admin Role
- **Access Level**: Organization-scoped access
- **Can Do**:
  - Manage users within their organization
  - Create and manage courses within their organization
  - View analytics for their organization
  - Manage organization settings

### Organization User Role
- **Access Level**: Personal access within organization
- **Can Do**:
  - View and enroll in courses within their organization
  - Access their own progress and certificates
  - Update their own profile

## Data Isolation Examples

### Course Access
```typescript
// SuperAdmin sees all courses
GET /courses // Returns courses from all organizations

// Organization Admin sees only their organization's courses
GET /courses // Returns courses where organizationId = user's organization

// Organization User sees courses they can access
GET /courses // Returns courses they're enrolled in or have access to
```

### User Management
```typescript
// SuperAdmin sees all users
GET /users // Returns all users across all organizations

// Organization Admin sees only their organization's users
GET /users // Returns users where organizationId = user's organization

// Organization User sees only themselves
GET /users // Returns only their own user record
```

## Setup Instructions

### 1. Run Database Migration
```bash
npm run migration:run
```

### 2. Create SuperAdmin Role and User
```bash
npm run ts-node src/scripts/create-superadmin-role.ts
```

### 3. Login as SuperAdmin
```http
POST /auth/login
Content-Type: application/json

{
  "email": "superadmin@nebula.com",
  "password": "SuperAdmin123!"
}
```

### 4. Create Your First Organization
```http
POST /organizations
Authorization: Bearer <superadmin-jwt-token>
Content-Type: application/json

{
  "name": "Your Organization",
  "email": "contact@yourorg.com",
  "description": "Your organization description"
}
```

### 5. Create Organization Admin
```http
POST /organizations/admins
Authorization: Bearer <superadmin-jwt-token>
Content-Type: application/json

{
  "email": "admin@yourorg.com",
  "firstName": "Admin",
  "lastName": "User",
  "username": "adminuser",
  "password": "AdminPassword123!",
  "organizationId": "your-organization-uuid",
  "role": "admin",
  "isAdmin": true
}
```

## Security Considerations

1. **JWT Token Validation**: All endpoints validate JWT tokens
2. **Role-Based Access**: Access is controlled by user roles and organization membership
3. **Data Isolation**: Users can only access data within their organization scope
4. **SuperAdmin Protection**: SuperAdmin endpoints are protected by SuperAdminGuard
5. **Input Validation**: All inputs are validated using class-validator decorators

## Error Handling

### Common Error Responses

#### 401 Unauthorized
```json
{
  "statusCode": 401,
  "message": "Unauthorized",
  "error": "Unauthorized"
}
```

#### 403 Forbidden (Not SuperAdmin)
```json
{
  "statusCode": 403,
  "message": "Insufficient permissions - SuperAdmin role required",
  "error": "Forbidden"
}
```

#### 404 Not Found
```json
{
  "statusCode": 404,
  "message": "Organization not found",
  "error": "Not Found"
}
```

#### 409 Conflict
```json
{
  "statusCode": 409,
  "message": "Organization with this name already exists",
  "error": "Conflict"
}
```

## Testing the Implementation

### 1. Test SuperAdmin Access
```bash
# Login as superadmin
curl -X POST http://localhost:3000/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "superadmin@nebula.com", "password": "SuperAdmin123!"}'

# Use the returned JWT token for subsequent requests
```

### 2. Test Organization Creation
```bash
curl -X POST http://localhost:3000/organizations \
  -H "Authorization: Bearer <your-jwt-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Organization",
    "email": "test@example.com",
    "description": "Test organization for B2B system"
  }'
```

### 3. Test Organization Admin Creation
```bash
curl -X POST http://localhost:3000/organizations/admins \
  -H "Authorization: Bearer <your-jwt-token>" \
  -H "Content-Type: application/json" \
  -d '{
    "email": "admin@testorg.com",
    "firstName": "Test",
    "lastName": "Admin",
    "username": "testadmin",
    "password": "TestPassword123!",
    "organizationId": "your-organization-uuid",
    "role": "admin",
    "isAdmin": true
  }'
```

## Future Enhancements

1. **Organization Settings**: Allow organizations to customize their LMS settings
2. **Billing Integration**: Add subscription and billing management
3. **White-labeling**: Allow organizations to customize branding
4. **Advanced Analytics**: Organization-specific analytics and reporting
5. **API Rate Limiting**: Per-organization API rate limiting
6. **Audit Logging**: Track all administrative actions
7. **Multi-tenant Database**: Separate databases per organization for enhanced isolation

