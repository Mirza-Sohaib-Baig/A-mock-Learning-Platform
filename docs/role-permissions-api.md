# Role & Permissions API Documentation

This document describes the APIs for managing roles and permissions in a module-based system that matches your frontend design.

## Database Structure

The system follows this structure:
- **Permissions Table**: Stores individual permissions with module/function/action structure
- **Roles Table**: Stores roles with timestamps, status, and description
- **Role_Permissions Pivot Table**: Links roles to permissions (many-to-many)
- **Users Table**: Stores user information
- **User_Roles Pivot Table**: Links users to roles (many-to-many)
- **User_Permissions Pivot Table**: Links users to direct permissions (many-to-many)

## Overview

The role-permissions system supports:
- **Module-based permissions**: User, Course, Assessment
- **Function-based actions**: Account, Roles, Profile, Courses, Content, Resources, Assessment, Grading, Pricing, Quizzes, Assignments, Practicum
- **Action types**: Create, View, Edit
- **Role management**: Create, read, update, delete roles with assigned permissions
- **Role status management**: Activate/deactivate roles (active/inactive)
- **Advanced filtering**: Filter roles by status, name, and search terms
- **Pagination**: Support for paginated role listings
- **User-role assignment**: Assign/remove roles to/from users
- **Permission inheritance**: Users get permissions from their roles + direct assignments

## Standard Response Format

All APIs return data in this standardized format:

```json
{
  "code": 200,
  "status": "success",
  "message": "Request successful",
  "data": [...]
}
```

## API Endpoints

### 1. Get Permission Structure
**GET** `/permissions/structure`

Returns the available permission structure for the frontend to render checkboxes.

**Response:**
```json
{
  "modules": [
    {
      "module": "User",
      "functions": ["Account", "Roles", "Profile", "Courses"],
      "actions": ["Create", "View", "Edit"]
    },
    {
      "module": "Course", 
      "functions": ["Content", "Resources", "Assessment", "Grading", "Pricing"],
      "actions": ["Create", "View", "Edit"]
    },
    {
      "module": "Assessment",
      "functions": ["Quizzes", "Assignments", "Practicum"],
      "actions": ["Create", "View", "Edit"]
    }
  ]
}
```

### 2. Get All Permissions
**GET** `/permissions`

Returns all permissions in the standardized format.

**Response:**
```json
{
  "code": 200,
  "status": "success",
  "message": "Request successful",
  "data": [
    {
      "id": "5f55f473-99e1-4229-91b5-f8eacbc18be7",
      "name": "create_users",
      "module": "User",
      "function": "Account",
      "action": "Create",
      "isActive": true
    },
    {
      "id": "be48c5c0-3bd4-4460-bc91-fbc8d43e7e01",
      "name": "view_users",
      "module": "User",
      "function": "Account",
      "action": "View",
      "isActive": true
    }
  ]
}
```

### 3. Create Role
**POST** `/roles`

Creates a new role with module-based permissions.

**Request Body:**
```json
{
  "name": "Course Manager",
  "description": "Manages course content and resources",
  "permissions": {
    "User": {
      "Account": { "Create": false, "View": true, "Edit": false },
      "Roles": { "Create": false, "View": true, "Edit": false },
      "Profile": { "Create": false, "View": true, "Edit": true },
      "Courses": { "Create": false, "View": true, "Edit": false }
    },
    "Course": {
      "Content": { "Create": true, "View": true, "Edit": true },
      "Resources": { "Create": true, "View": true, "Edit": false },
      "Assessment": { "Create": true, "View": true, "Edit": true },
      "Grading": { "Create": false, "View": true, "Edit": false },
      "Pricing": { "Create": false, "View": true, "Edit": false }
    },
    "Assessment": {
      "Quizzes": { "Create": true, "View": true, "Edit": true },
      "Assignments": { "Create": true, "View": true, "Edit": false },
      "Practicum": { "Create": false, "View": true, "Edit": false }
    }
  }
}
```

**Alternative Request Body (using permissionIds):**
```json
{
  "name": "Course Manager",
  "description": "Manages course content and resources",
  "permissionIds": ["uuid-1", "uuid-2", "uuid-3"]
}
```

**Response:**
```json
{
  "code": 201,
  "status": "success",
  "message": "Role created successfully",
  "data": {
    "id": "uuid-string",
    "name": "Course Manager",
    "description": "Manages course content and resources",
    "status": true,
    "permissions": {
      "User": {
        "Account": { "Create": false, "View": true, "Edit": false },
        "Roles": { "Create": false, "View": true, "Edit": false },
        "Profile": { "Create": false, "View": true, "Edit": true },
        "Courses": { "Create": false, "View": true, "Edit": false }
      },
      "Course": {
        "Content": { "Create": true, "View": true, "Edit": true },
        "Resources": { "Create": true, "View": true, "Edit": false },
        "Assessment": { "Create": true, "View": true, "Edit": true },
        "Grading": { "Create": false, "View": true, "Edit": false },
        "Pricing": { "Create": false, "View": true, "Edit": false }
      },
      "Assessment": {
        "Quizzes": { "Create": true, "View": true, "Edit": true },
        "Assignments": { "Create": true, "View": true, "Edit": false },
        "Practicum": { "Create": false, "View": true, "Edit": false }
      }
    },
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### 4. Get All Roles (with Filtering & Pagination)
**GET** `/roles`

Returns all roles with filtering and pagination support.

**Query Parameters:**
- `page` (optional): Page number (default: 1)
- `limit` (optional): Items per page (default: 10)
- `search` (optional): Search in name and description
- `status` (optional): Filter by status (true = active, false = inactive)
- `name` (optional): Filter by exact role name

**Example Requests:**
```bash
# Get all roles (default pagination)
GET /roles

# Get roles with pagination
GET /roles?page=2&limit=20

# Search roles
GET /roles?search=manager

# Filter by status
GET /roles?status=true

# Filter by name
GET /roles?name=Admin

# Combined filters
GET /roles?page=1&limit=10&search=course&status=true
```

**Response:**
```json
{
  "code": 200,
  "status": "success",
  "message": "Request successful",
  "data": {
    "items": [
      {
        "id": "uuid-string",
        "name": "Admin",
        "description": "Full system administrator",
        "status": true,
        "permissions": {
          "User": {
            "Account": { "Create": true, "View": true, "Edit": true },
            "Roles": { "Create": true, "View": true, "Edit": true },
            "Profile": { "Create": true, "View": true, "Edit": true },
            "Courses": { "Create": true, "View": true, "Edit": true }
          },
          "Course": {
            "Content": { "Create": true, "View": true, "Edit": true },
            "Resources": { "Create": true, "View": true, "Edit": true },
            "Assessment": { "Create": true, "View": true, "Edit": true },
            "Grading": { "Create": true, "View": true, "Edit": true },
            "Pricing": { "Create": true, "View": true, "Edit": true }
          },
          "Assessment": {
            "Quizzes": { "Create": true, "View": true, "Edit": true },
            "Assignments": { "Create": true, "View": true, "Edit": true },
            "Practicum": { "Create": true, "View": true, "Edit": true }
          }
        },
        "createdAt": "2024-01-01T00:00:00.000Z",
        "updatedAt": "2024-01-01T00:00:00.000Z"
      }
    ],
    "total": 25
  }
}
```

### 5. Get Role by ID
**GET** `/roles/{id}`

Returns a specific role with its permissions (used for edit screen).

**Response:** Same format as create role response.

### 6. Update Role
**PATCH** `/roles/{id}`

Updates an existing role and its permissions.

**Request Body:** Same as create role request body (all fields optional).

**Response:** Same format as create role response.

### 7. Update Role Status
**PATCH** `/roles/{id}/status`

Toggles a role's status (active/inactive).

**Request Body:**
```json
{
  "status": true
}
```

**Response:**
```json
{
  "code": 200,
  "status": "success",
  "message": "Role status updated successfully",
  "data": {
    "id": "uuid-string",
    "name": "Course Manager",
    "description": "Manages course content and resources",
    "status": true,
    "permissions": {...},
    "createdAt": "2024-01-01T00:00:00.000Z",
    "updatedAt": "2024-01-01T00:00:00.000Z"
  }
}
```

### 8. Delete Role
**DELETE** `/roles/{id}`

Deletes a role.

**Response:** 200 OK

### 9. Export Roles to CSV
**POST** `/roles/export-csv`

Exports roles with their permissions to a CSV file.

**Request Body:**
```json
{
  "roleIds": ["uuid1", "uuid2", "uuid3"]
}
```

**OR**

```json
{
  "exportAll": "all"
}
```

**Response:** CSV file download with the following structure:

**CSV Headers:**
- Role ID
- Role Name
- Description
- Status
- Created At
- Updated At
- Permissions

**CSV Content Example:**
```csv
"Role ID","Role Name","Description","Status","Created At","Updated At","Permissions"
"45de93d3-3250-4891-813c-74047582b610","Admin","Full system administrator","Active","2024-01-01T00:00:00.000Z","2024-01-01T00:00:00.000Z","User.Account: Create, View, Edit; User.Roles: Create, View, Edit; Course.Content: Create, View, Edit"
"fecda10a-d72e-4d3a-b51f-4f1a05c31d61","Manager","Department manager","Active","2024-01-01T00:00:00.000Z","2024-01-01T00:00:00.000Z","User.Account: View; Course.Content: Create, View"
```

**Permission Format in CSV:**
- Permissions are grouped by Module.Function: Actions
- Multiple permission groups are separated by semicolons
- Actions are comma-separated
- Example: `"User.Account: Create, View, Edit; Course.Content: Create, View"`

### 10. Assign Roles to User
**POST** `/users/{id}/roles`

Assigns roles to a user through the user_roles pivot table.

**Request Body:**
```json
{
  "roleIds": ["role-uuid-1", "role-uuid-2"]
}
```

**Response:** Updated user object with roles.

### 11. Remove Roles from User
**DELETE** `/users/{id}/roles`

Removes roles from a user.

**Request Body:**
```json
{
  "roleIds": ["role-uuid-1", "role-uuid-2"]
}
```

**Response:** Updated user object with remaining roles.

### 12. Get User Roles
**GET** `/users/{id}/roles`

Returns all roles assigned to a user.

**Response:**
```json
[
  {
    "id": "role-uuid",
    "name": "Course Manager",
    "status": true,
    "permissions": [...]
  }
]
```

### 13. Get User Permissions
**GET** `/users/{id}/permissions`

Returns all permissions for a user (from roles + direct assignments).

**Response:**
```json
{
  "permissions": [
    "User.Account.View",
    "User.Profile.Edit",
    "Course.Content.Create",
    "Course.Content.View",
    "Course.Content.Edit"
  ]
}
```

## Permission Structure

### Modules and Functions:

**User Module:**
- Account (Create, View, Edit)
- Roles (Create, View, Edit)
- Profile (Create, View, Edit)
- Courses (Create, View, Edit)

**Course Module:**
- Content (Create, View, Edit)
- Resources (Create, View, Edit)
- Assessment (Create, View, Edit)
- Grading (Create, View, Edit)
- Pricing (Create, View, Edit)

**Assessment Module:**
- Quizzes (Create, View, Edit)
- Assignments (Create, View, Edit)
- Practicum (Create, View, Edit)

## Frontend Integration

### Role Creation Screen
1. Call `GET /permissions/structure` to get available modules/functions/actions
2. Render checkboxes based on the structure
3. When user submits, call `POST /roles` with the permission structure

### Role Edit Screen
1. Call `GET /roles/{id}` to get current role permissions
2. Pre-populate checkboxes based on the response
3. When user submits, call `PATCH /roles/{id}` with updated permissions

### Role Listing Screen
1. Call `GET /roles` with appropriate filters and pagination
2. Display roles in a table with status indicators
3. Provide search and filter controls
4. Implement pagination controls

### Role Status Management
1. Use `PATCH /roles/{id}/status` to toggle role status
2. Update UI to reflect active/inactive status
3. Filter roles by status as needed

### User Role Assignment Screen
1. Call `GET /users/{id}/roles` to get current user roles
2. Call `GET /roles` to get available roles
3. Use `POST /users/{id}/roles` to assign roles
4. Use `DELETE /users/{id}/roles` to remove roles

### Example Frontend Usage

```javascript
// Get permission structure
const structure = await fetch('/permissions/structure').then(r => r.json());

// Get all permissions
const permissionsResponse = await fetch('/permissions').then(r => r.json());
const permissions = permissionsResponse.data;

// Create role with selected permissions
const roleData = {
  name: "Course Manager",
  description: "Manages course content and resources",
  permissions: {
    User: {
      Account: { Create: false, View: true, Edit: false },
      Roles: { Create: false, View: true, Edit: false },
      Profile: { Create: false, View: true, Edit: true },
      Courses: { Create: false, View: true, Edit: false }
    },
    Course: {
      Content: { Create: true, View: true, Edit: true },
      Resources: { Create: true, View: true, Edit: false },
      Assessment: { Create: true, View: true, Edit: true },
      Grading: { Create: false, View: true, Edit: false },
      Pricing: { Create: false, View: true, Edit: false }
    },
    Assessment: {
      Quizzes: { Create: true, View: true, Edit: true },
      Assignments: { Create: true, View: true, Edit: false },
      Practicum: { Create: false, View: true, Edit: false }
    }
  }
};

const newRoleResponse = await fetch('/roles', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify(roleData)
}).then(r => r.json());

const newRole = newRoleResponse.data;

// Get roles with filtering and pagination
const rolesResponse = await fetch('/roles?page=1&limit=10&search=manager&status=true')
  .then(r => r.json());
const { items: roles, total } = rolesResponse.data;

// Toggle role status
await fetch(`/roles/${roleId}/status`, {
  method: 'PATCH',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ status: false })
});

// Assign role to user
await fetch(`/users/${userId}/roles`, {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ roleIds: [newRole.id] })
});

// Get user permissions
const userPermissions = await fetch(`/users/${userId}/permissions`).then(r => r.json());
```

## Setup Instructions

### 1. Run Database Migrations
```bash
npm run migration:run
```

This will:
- Update the permission table structure (add module, function, action, isActive fields)
- Add timestamp fields to the roles table
- Add status and description fields to the roles table
- Seed the permissions table with all 45 required permissions

### 2. Test the APIs
```bash
# Get all permissions
curl http://localhost:3000/api/permissions

# Get permission structure
curl http://localhost:3000/api/permissions/structure

# Get all roles with filtering
curl "http://localhost:3000/api/roles?page=1&limit=10&search=admin&status=true"

# Create a role
curl -X POST http://localhost:3000/api/roles \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{
    "name": "Test Role",
    "description": "Test role description",
    "permissions": {
      "User": {
        "Account": { "Create": false, "View": true, "Edit": false }
      }
    }
  }'

# Toggle role status
curl -X PATCH http://localhost:3000/api/roles/ROLE_ID/status \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -d '{"status": false}'
```

## Database Migrations

The following migrations will be run in order:

1. **1752764032211-UpdatePermissionStructure.ts** - Adds module/function/action fields to permissions
2. **1752764032212-AddRoleTimestamps.ts** - Adds timestamp fields to roles  
3. **1752764032213-SeedPermissions.ts** - Seeds the permissions table with all required permissions
4. **1752764032217-AddRoleStatus.ts** - Adds status and description fields to roles table

The permissions migration will automatically insert all 45 permissions with the exact structure you specified:

- **User Module**: Account, Roles, Profile, Courses (12 permissions)
- **Course Module**: Content, Resources, Assessment, Grading, Pricing (15 permissions)  
- **Assessment Module**: Quizzes, Assignments, Practicum (9 permissions)

## Authentication & Authorization

- **Read operations** (GET): No authentication required
- **Write operations** (POST, PATCH, DELETE): JWT Bearer token + Admin role required

## Error Responses

- **400 Bad Request**: Invalid role data or permission structure
- **401 Unauthorized**: Missing or invalid JWT token
- **403 Forbidden**: Insufficient permissions
- **404 Not Found**: Role or user not found
- **409 Conflict**: Role name already exists

## Role Status Management

### Status Values
- `true`: Role is active and can be assigned to users
- `false`: Role is inactive and cannot be assigned to users

### Status Behavior
- Inactive roles are still visible in listings but marked as inactive
- Users cannot be assigned inactive roles
- Existing users with inactive roles retain their permissions
- Status can be toggled at any time

## Filtering & Search

### Search Functionality
- Searches across role `name` and `description` fields
- Case-insensitive partial matching
- Can be combined with other filters

### Status Filtering
- Filter by `status: true` to show only active roles
- Filter by `status: false` to show only inactive roles
- Omit status parameter to show all roles

### Name Filtering
- Exact match on role name
- Useful for specific role lookups

### Pagination
- Default: 10 items per page
- Configurable via `limit` parameter
- Returns total count for pagination controls 