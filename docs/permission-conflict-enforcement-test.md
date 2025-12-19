# Permission Conflict Enforcement - Test Cases

This document demonstrates how the permission conflict system enforces restrictions and prevents incompatible permissions from being assigned.

## Implementation Status

✅ **Fully Implemented** - The validation runs in:
- `RolesService.create()` - Line 165
- `RolesService.update()` - Line 504

## How It Works

1. When creating/updating a role with `baseRoleId`, the persona is inherited from the base role
2. All permissions are validated against the persona's conflict rules
3. If conflicts are detected, a `BadRequestException` is thrown with detailed error messages

## Test Cases

### ✅ Test 1: Valid Learner Role

**Request:**
```json
POST /api/roles
{
  "name": "Custom Learner Role",
  "baseRoleId": "<learner-base-role-id>",
  "permissions": {
    "User": {
      "Profile": { "View": true, "Edit": true }
    },
    "Course": {
      "Course": { "View": true, "Enroll": true }
    },
    "RRI": {
      "RRI": { "Take": true }
    }
  }
}
```

**Expected Result:** ✅ Success - All permissions are valid for learner persona

---

### ❌ Test 2: Learner Role with Admin Permissions (Should Fail)

**Request:**
```json
POST /api/roles
{
  "name": "Invalid Learner Role",
  "baseRoleId": "<learner-base-role-id>",
  "permissions": {
    "User": {
      "Account": { "View": true, "Edit": true },  // ❌ Admin-only
      "Profile": { "View": true, "Edit": true }   // ✅ OK
    }
  }
}
```

**Expected Result:** ❌ **400 Bad Request**
```json
{
  "statusCode": 400,
  "message": "Permission conflicts detected: Permission 'user.account.view' conflicts with persona 'learner'; Permission 'user.account.edit' conflicts with persona 'learner'",
  "error": "Bad Request"
}
```

---

### ❌ Test 3: Learner Role with RRI_VIEW (Should Fail)

**Request:**
```json
POST /api/roles
{
  "name": "Invalid Learner Role",
  "baseRoleId": "<learner-base-role-id>",
  "permissions": {
    "RRI": {
      "RRI": { "View": true, "Take": true }  // ❌ RRI_VIEW not allowed for learners
    }
  }
}
```

**Expected Result:** ❌ **400 Bad Request**
```json
{
  "statusCode": 400,
  "message": "Permission conflicts detected: Permission 'rri.view' conflicts with persona 'learner'",
  "error": "Bad Request"
}
```

---

### ❌ Test 4: Learner Role with Multiple Dashboard Permissions (Should Fail)

**Request:**
```json
POST /api/roles
{
  "name": "Invalid Learner Role",
  "baseRoleId": "<learner-base-role-id>",
  "permissions": {
    "Dashboard": {
      "Learner": { "View": true },  // ✅ OK
      "Admin": { "View": true }      // ❌ Multiple dashboards
    }
  }
}
```

**Expected Result:** ❌ **400 Bad Request**
```json
{
  "statusCode": 400,
  "message": "Permission conflicts detected: Multiple dashboard permissions found: dashboard.learner.view, dashboard.admin.view. Only one dashboard permission is allowed.",
  "error": "Bad Request"
}
```

---

### ❌ Test 5: Instructor Role with Admin Permissions (Should Fail)

**Request:**
```json
POST /api/roles
{
  "name": "Invalid Instructor Role",
  "baseRoleId": "<instructor-base-role-id>",
  "permissions": {
    "User": {
      "Account": { "View": true },  // ❌ Admin-only
      "Roles": { "Create": true }    // ❌ Admin-only
    }
  }
}
```

**Expected Result:** ❌ **400 Bad Request**
```json
{
  "statusCode": 400,
  "message": "Permission conflicts detected: Permission 'user.account.view' conflicts with persona 'instructor'; Permission 'user.role.create' conflicts with persona 'instructor'",
  "error": "Bad Request"
}
```

---

### ❌ Test 6: Instructor Role with RRI Permissions (Should Fail)

**Request:**
```json
POST /api/roles
{
  "name": "Invalid Instructor Role",
  "baseRoleId": "<instructor-base-role-id>",
  "permissions": {
    "RRI": {
      "RRI": { "View": true, "Take": true }  // ❌ Instructor cannot have RRI
    }
  }
}
```

**Expected Result:** ❌ **400 Bad Request**
```json
{
  "statusCode": 400,
  "message": "Permission conflicts detected: Permission 'rri.view' conflicts with persona 'instructor'; Permission 'rri.take' conflicts with persona 'instructor'",
  "error": "Bad Request"
}
```

---

### ❌ Test 7: Coach Role with RRI Permissions (Should Fail)

**Request:**
```json
POST /api/roles
{
  "name": "Invalid Coach Role",
  "baseRoleId": "<coach-base-role-id>",
  "permissions": {
    "RRI": {
      "RRI": { "View": true }  // ❌ Coach cannot have RRI
    }
  }
}
```

**Expected Result:** ❌ **400 Bad Request**
```json
{
  "statusCode": 400,
  "message": "Permission conflicts detected: Permission 'rri.view' conflicts with persona 'coach'",
  "error": "Bad Request"
}
```

---

### ❌ Test 8: Admin Role with RRI_TAKE (Should Fail)

**Request:**
```json
POST /api/roles
{
  "name": "Invalid Admin Role",
  "baseRoleId": "<admin-base-role-id>",
  "permissions": {
    "RRI": {
      "RRI": { "View": true, "Take": true }  // ❌ Admin cannot take RRI
    }
  }
}
```

**Expected Result:** ❌ **400 Bad Request**
```json
{
  "statusCode": 400,
  "message": "Permission conflicts detected: Permission 'rri.take' conflicts with persona 'admin'",
  "error": "Bad Request"
}
```

---

### ❌ Test 9: Non-Admin Role with System Permissions (Should Fail)

**Request:**
```json
POST /api/roles
{
  "name": "Invalid Role",
  "baseRoleId": "<learner-base-role-id>",
  "permissions": {
    "System": {
      "Superadmin": { "View": true }  // ❌ System permissions only for superadmin
    }
  }
}
```

**Expected Result:** ❌ **400 Bad Request**
```json
{
  "statusCode": 400,
  "message": "Permission conflicts detected: System permissions found: system.superadmin. System permissions are only allowed for superadmin persona.",
  "error": "Bad Request"
}
```

---

### ✅ Test 10: Valid Admin Role

**Request:**
```json
POST /api/roles
{
  "name": "Custom Admin Role",
  "baseRoleId": "<admin-base-role-id>",
  "permissions": {
    "User": {
      "Account": { "View": true, "Edit": true },  // ✅ Admin can have
      "Profile": { "View": true, "Edit": true }    // ✅ Admin can have
    },
    "RRI": {
      "RRI": { "View": true }  // ✅ Admin can view RRI
    }
  }
}
```

**Expected Result:** ✅ Success - All permissions are valid for admin persona

---

## Edge Cases

### Case 1: Role Without baseRoleId

**Request:**
```json
POST /api/roles
{
  "name": "Role Without Base",
  "permissions": {
    "User": {
      "Account": { "View": true }  // No persona, validation might not catch this
    }
  }
}
```

**Current Behavior:** 
- If `baseRoleId` is not provided, `persona` will be `null`
- Validation will return `{ isValid: true, errors: [] }` for `null` persona
- ⚠️ **This is a potential gap** - roles without baseRoleId might bypass validation

**Recommendation:** Consider requiring `baseRoleId` for all custom roles, or add additional validation for roles without persona.

---

### Case 2: Updating Role to Change Persona

**Request:**
```json
PATCH /api/roles/:id
{
  "baseRoleId": "<learner-base-role-id>",  // Changing from admin to learner
  "permissions": {
    "User": {
      "Account": { "View": true }  // ❌ Should fail - learner can't have account permissions
    }
  }
}
```

**Expected Result:** ❌ **400 Bad Request** - Validation should catch this when persona changes

---

## How to Test

### Using cURL

```bash
# Test 1: Try to create learner role with admin permissions (should fail)
curl -X POST http://localhost:4000/api/roles \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <admin-token>" \
  -d '{
    "name": "Invalid Learner Role",
    "baseRoleId": "<learner-base-role-id>",
    "permissions": {
      "User": {
        "Account": { "View": true, "Edit": true }
      }
    }
  }'
```

### Using Postman/Swagger

1. Navigate to `/api/roles` POST endpoint
2. Try creating a role with conflicting permissions
3. Verify you get a 400 error with detailed conflict messages

---

## Summary

✅ **Enforcement is Active:**
- Validation runs on role creation
- Validation runs on role updates
- Detailed error messages are returned
- Prevents incompatible permissions from being assigned

⚠️ **Potential Gap:**
- Roles without `baseRoleId` (no persona) might bypass validation
- Consider requiring `baseRoleId` for all custom roles

✅ **Protected Permissions for Learners:**
- ❌ `user.account.*` - All account management permissions
- ❌ `user.role.create/edit/delete` - Role management
- ❌ `rri.view` - RRI viewing
- ❌ `course.create/edit/delete` - Course management
- ❌ `dashboard.*` (except `dashboard.learner.view`) - Other dashboards
- ❌ System permissions
- ✅ `user.profile.view/edit` - Own profile (allowed)
- ✅ `rri.take` - Taking RRI (allowed)

