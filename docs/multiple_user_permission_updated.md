# Multiple User Roles API Documentation

## 1. Users List API

**Endpoint:** `GET /api/users?page=1&limit=10`

**Response:**
```json
{
    "code": 200,
    "status": "success",
    "message": "Users retrieved successfully",
    "data": {
        "items": [
            {
                "userId": "04730ad9-972d-487a-a840-b8da2522b9d5",
                "firstName": "adminperm",
                "lastName": "",
                "email": "adminperm@test.com",
                "phoneNumber": "0900748601",
                "department": ".net",
                "status": 1,
                "roles": [
                    {
                        "id": "0b3c3301-3b5f-4bda-9884-ba3fb08d0510",
                        "name": "multi roles",
                        "description": null,
                        "status": true,
                        "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                        "persona": "admin",
                        "baseRoleId": "1822875d-042d-43cd-a6c0-f8e2505dae46",
                        "isSystemRole": false
                    },
                    {
                        "id": "1822875d-042d-43cd-a6c0-f8e2505dae46",
                        "name": "admin",
                        "description": "Organizational administrator",
                        "status": true,
                        "organizationId": null,
                        "persona": "admin",
                        "baseRoleId": null,
                        "isSystemRole": true
                    }
                ],
                "userOrganizations": [...]
            }
        ],
        "total": 23,
        "page": 1,
        "limit": 10,
        "totalPages": 3
    }
}
```

**Note:** The `roles` array now supports multiple roles per user.

---

## 2. User Create API

**Endpoint:** `POST /api/users`

**Request (Multiple Roles):**
```json
{
    "username": "john_doe",
    "email": "john@example.com",
    "password": "password123",
    "firstName": "John",
    "lastName": "Doe",
    "phoneNumber": "+1234567890",
    "department": "Engineering",
    "roleIds": [
        "0b3c3301-3b5f-4bda-9884-ba3fb08d0510",
        "1822875d-042d-43cd-a6c0-f8e2505dae46"
    ]
}
```

**Request (Single Role - Backward Compatible):**
```json
{
    "username": "john_doe",
    "email": "john@example.com",
    "password": "password123",
    "firstName": "John",
    "lastName": "Doe",
    "roleIds": ["0b3c3301-3b5f-4bda-9884-ba3fb08d0510"]
}
```

**Response:**
```json
{
    "code": 201,
    "status": "success",
    "message": "User created successfully",
    "data": {
        "userId": "04730ad9-972d-487a-a840-b8da2522b9d5",
        "username": "john_doe",
        "email": "john@example.com",
        "firstName": "John",
        "lastName": "Doe",
        "phoneNumber": "+1234567890",
        "department": "Engineering",
        "status": 1,
        "roles": [
            {
                "id": "0b3c3301-3b5f-4bda-9884-ba3fb08d0510",
                "name": "multi roles",
                "description": null,
                "status": true,
                "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                "persona": "admin",
                "baseRoleId": "1822875d-042d-43cd-a6c0-f8e2505dae46",
                "isSystemRole": false
            },
            {
                "id": "1822875d-042d-43cd-a6c0-f8e2505dae46",
                "name": "admin",
                "description": "Organizational administrator",
                "status": true,
                "organizationId": null,
                "persona": "admin",
                "baseRoleId": null,
                "isSystemRole": true
            }
        ],
        "dateCreated": "2026-01-06T10:32:33.197Z"
    }
}
```

**Key Points:**
- `roleIds` is an array of role UUIDs
- Multiple roles can be assigned during user creation
- All roles are returned in the response `roles` array

---

## 3. User Update API

**Endpoint:** `PATCH /api/users/:userId` or `POST /api/users/:userId`

**Request (Multiple Roles):**
```json
{
    "fullName": "John Doe Updated",
    "email": "john.updated@example.com",
    "phoneNumber": "0900748601",
    "department": ".net",
    "joinDate": "2026-01-06",
    "status": "active",
    "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
    "roleIds": [
        "0b3c3301-3b5f-4bda-9884-ba3fb08d0510",
        "1822875d-042d-43cd-a6c0-f8e2505dae46",
        "ee32e6f9-97a0-456f-b7fa-ee2cf88c8f5e"
    ]
}
```

**Request (Single Role - Backward Compatible):**
```json
{
    "fullName": "John Doe Updated",
    "email": "john.updated@example.com",
    "phoneNumber": "0900748601",
    "department": ".net",
    "joinDate": "2026-01-06",
    "status": "active",
    "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
    "roleId": "0b3c3301-3b5f-4bda-9884-ba3fb08d0510"
}
```

**Response:**
```json
{
    "code": 200,
    "status": "success",
    "message": "Success",
    "data": {
        "userId": "04730ad9-972d-487a-a840-b8da2522b9d5",
        "firstName": "John",
        "lastName": "Doe Updated",
        "email": "john.updated@example.com",
        "phoneNumber": "0900748601",
        "department": ".net",
        "joinDate": "2026-01-06T00:00:00.000Z",
        "status": 1,
        "roles": [
            {
                "id": "0b3c3301-3b5f-4bda-9884-ba3fb08d0510",
                "name": "multi roles",
                "description": null,
                "status": true,
                "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                "persona": "admin",
                "baseRoleId": "1822875d-042d-43cd-a6c0-f8e2505dae46",
                "isSystemRole": false
            },
            {
                "id": "1822875d-042d-43cd-a6c0-f8e2505dae46",
                "name": "admin",
                "description": "Organizational administrator",
                "status": true,
                "organizationId": null,
                "persona": "admin",
                "baseRoleId": null,
                "isSystemRole": true
            },
            {
                "id": "ee32e6f9-97a0-456f-b7fa-ee2cf88c8f5e",
                "name": "coach",
                "description": "Coach with learner support",
                "status": true,
                "organizationId": null,
                "persona": "coach",
                "baseRoleId": null,
                "isSystemRole": true
            }
        ],
        "userOrganizations": [
            {
                "userOrgId": "55839ca1-9442-4356-befc-e48e68a2897e",
                "userId": "04730ad9-972d-487a-a840-b8da2522b9d5",
                "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                "isAdmin": false,
                "role": "multi roles",
                "status": "active",
                "organization": {
                    "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                    "name": "Nebula Learning"
                }
            }
        ],
        "_timezone": "UTC"
    }
}
```

**Key Points:**
- `roleIds` (array) - Assigns multiple roles, replaces all existing roles
- `roleId` (string) - Single role assignment for backward compatibility
- If both `roleId` and `roleIds` are provided, `roleIds` takes precedence
- All assigned roles are returned in the response `roles` array
- The `userOrganizations.role` field shows the first role name (for backward compatibility)

---

---

## 4. Admin User Create API

**Endpoint:** `POST /api/users/admin`

**Request (Multiple Roles):**
```json
{
    "fullName": "John Doe",
    "email": "john@example.com",
    "phoneNumber": "+1234567890",
    "department": "Engineering",
    "joinDate": "2026-01-06",
    "assignedTier": "free",
    "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
    "roleIds": [
        "0b3c3301-3b5f-4bda-9884-ba3fb08d0510",
        "1822875d-042d-43cd-a6c0-f8e2505dae46"
    ]
}
```

**Request (Single Role - Backward Compatible):**
```json
{
    "fullName": "John Doe",
    "email": "john@example.com",
    "phoneNumber": "+1234567890",
    "department": "Engineering",
    "joinDate": "2026-01-06",
    "assignedTier": "free",
    "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
    "roleId": "0b3c3301-3b5f-4bda-9884-ba3fb08d0510"
}
```

**Response:**
```json
{
    "code": 201,
    "status": "success",
    "message": "Admin user created successfully",
    "data": {
        "user": {
            "userId": "04730ad9-972d-487a-a840-b8da2522b9d5",
            "firstName": "John",
            "lastName": "Doe",
            "email": "john@example.com",
            "phoneNumber": "+1234567890",
            "department": "Engineering",
            "status": 1,
            "roles": [
                {
                    "id": "0b3c3301-3b5f-4bda-9884-ba3fb08d0510",
                    "name": "multi roles",
                    "description": null,
                    "status": true,
                    "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                    "persona": "admin",
                    "baseRoleId": "1822875d-042d-43cd-a6c0-f8e2505dae46",
                    "isSystemRole": false
                },
                {
                    "id": "1822875d-042d-43cd-a6c0-f8e2505dae46",
                    "name": "admin",
                    "description": "Organizational administrator",
                    "status": true,
                    "organizationId": null,
                    "persona": "admin",
                    "baseRoleId": null,
                    "isSystemRole": true
                }
            ],
            "userOrganizations": [
                {
                    "userOrgId": "55839ca1-9442-4356-befc-e48e68a2897e",
                    "userId": "04730ad9-972d-487a-a840-b8da2522b9d5",
                    "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                    "isAdmin": true,
                    "role": "multi roles, admin",
                    "status": "active",
                    "organization": {
                        "organizationId": "1b6fcfea-af5c-4daa-8c71-e6e3194763d7",
                        "name": "Nebula Learning"
                    }
                }
            ]
        },
        "password": "generated_password_here"
    }
}
```

**Key Points:**
- `roleIds` (array) - Assigns multiple roles to the user
- `roleId` (string) - Single role assignment for backward compatibility
- If both `roleId` and `roleIds` are provided, `roleIds` takes precedence
- All assigned roles are returned in the response `roles` array
- The `userOrganizations.role` field shows comma-separated role names if multiple roles
- `isAdmin` is set to `true` if any of the assigned roles contains "admin" in the name

---

## Summary of Changes

### Code Level Changes (Already Implemented):
1. ✅ **CreateUserDto** - Already supports `roleIds` array
2. ✅ **UpdateUserDto** - Already supports both `roleIds` array and `roleId` single
3. ✅ **UsersService.create()** - Already handles multiple roles via `roleIds`
4. ✅ **UsersService.update()** - Already handles both `roleIds` and `roleId`
5. ✅ **UsersService.findAll()** - Already loads and returns multiple roles

### Database Level:
- ✅ No changes needed - User-Role relationship is already many-to-many via `user_roles` junction table

### Frontend Changes Required:
1. **Create User Form:**
   - Change role selector from single select to multi-select
   - Send `roleIds` array instead of single `roleId`

2. **Update User Form:**
   - Change role selector from single select to multi-select
   - Send `roleIds` array instead of single `roleId`
   - Pre-populate with existing user roles

3. **User List Display:**
   - Update UI to display multiple roles per user
   - Show all roles in the roles column

4. **API Calls:**
   - Update create user API call to send `roleIds: ["uuid1", "uuid2"]`
   - Update update user API call to send `roleIds: ["uuid1", "uuid2"]`
   - Handle `roles` array in response (already an array)

---

## Backward Compatibility

- ✅ Single `roleId` still works in update API
- ✅ Existing API responses remain compatible (roles is already an array)
- ✅ No breaking changes to existing functionality
