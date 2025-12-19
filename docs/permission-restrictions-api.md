# Permission Restrictions API

This API endpoint allows the frontend to know which permissions should be disabled/hidden when creating or editing roles based on the selected persona or base role.

## Endpoint

**GET** `/api/roles/permission-restrictions`

## Query Parameters

| Parameter | Type | Required | Description | Example |
|-----------|------|----------|-------------|---------|
| `persona` | string | No* | Persona name (admin, instructor, coach, learner) | `learner` |
| `baseRoleId` | string (UUID) | No* | Base role ID to get persona from | `uuid` |

\* Either `persona` or `baseRoleId` must be provided.

## Authentication

Requires JWT authentication (`Authorization: Bearer <token>`).

## Response Format

The response follows the standard API format (automatically wrapped by ResponseInterceptor) and uses nested module/function/action structure matching the whoami API format:

```json
{
  "code": 200,
  "status": "success",
  "message": "Success",
  "data": {
    "persona": "learner",
    "allowedPermissions": {
      "User": {
        "Profile": {
          "View": true,
          "Edit": true
        }
      },
      "Course": {
        "Courses": {
          "View": true,
          "Enroll": true,
          "List": true
        },
        "Content": {
          "View": true
        },
        "Assessment": {
          "View": true,
          "Take": true
        }
      },
      "RRI": {
        "RRI": {
          "Take": true
        }
      },
      "Dashboard": {
        "Learner": {
          "View": true
        }
      }
    }
  }
}
```

## Usage Examples

### Example 1: Get Restrictions for Learner Persona

```bash
GET /api/roles/permission-restrictions?persona=learner
```

**Response:** Returns all disallowed permissions for learner persona.

### Example 2: Get Restrictions from Base Role

```bash
GET /api/roles/permission-restrictions?baseRoleId=<learner-base-role-uuid>
```

**Response:** Fetches the base role, gets its persona, and returns restrictions.

### Example 3: Get Restrictions for Admin Persona

```bash
GET /api/roles/permission-restrictions?persona=admin
```

**Response:** Returns restrictions for admin (fewer restrictions than learner).

## Frontend Usage

### React/TypeScript Example

```typescript
// Fetch restrictions when base role is selected
const fetchPermissionRestrictions = async (baseRoleId: string) => {
  const response = await fetch(
    `/api/roles/permission-restrictions?baseRoleId=${baseRoleId}`,
    {
      headers: {
        'Authorization': `Bearer ${token}`,
      },
    }
  );
  const result = await response.json();
  const restrictions = result.data; // Extract data from wrapped response
  return restrictions;
};

// Use in permission checkbox component
const PermissionCheckbox = ({ permission, restrictions }) => {
  // Check if permission is allowed using nested structure
  // permission structure: { module: "User", function: "Account", action: "View" }
  const isAllowed = 
    restrictions.allowedPermissions[permission.module]?.[permission.function]?.[permission.action] === true;
  const reason = getRestrictionReason(permission, restrictions);
  
  return (
    <div>
      <input
        type="checkbox"
        checked={selected}
        disabled={isDisabled}
        title={isDisabled ? reason : ''}
      />
      <label>
        {permission.name}
        {isDisabled && <span className="text-muted"> (Not allowed for {restrictions.persona})</span>}
      </label>
    </div>
  );
};
```

### Vue.js Example

```vue
<template>
  <div v-for="permission in permissions" :key="permission.id">
    <input
      type="checkbox"
      :checked="isSelected(permission)"
      :disabled="isDisallowed(permission)"
      :title="getRestrictionReason(permission)"
    />
    <label>
      {{ permission.name }}
      <span v-if="isDisallowed(permission)" class="text-muted">
        (Not allowed for {{ restrictions.persona }})
      </span>
    </label>
  </div>
</template>

<script>
export default {
  data() {
    return {
      restrictions: null,
    };
  },
  async mounted() {
    // Fetch restrictions when base role changes
    if (this.baseRoleId) {
      const response = await fetch(
        `/api/roles/permission-restrictions?baseRoleId=${this.baseRoleId}`
      );
      const result = await response.json();
      this.restrictions = result.data; // Extract data from wrapped response
    }
  },
  methods: {
    isAllowed(permission) {
      // permission structure: { module: "User", function: "Account", action: "View" }
      return this.restrictions?.allowedPermissions[permission.module]?.[permission.function]?.[permission.action] === true;
    },
    getRestrictionReason(permission) {
      if (!this.isDisallowed(permission)) return '';
      
      // Check category restrictions
      for (const [category, restriction] of Object.entries(this.restrictions.restrictionsByCategory)) {
        if (restriction.disallowed.includes(permission.name)) {
          return restriction.reason;
        }
      }
      
      return 'Not allowed for this persona';
    },
  },
};
</script>
```

## Response Fields Explained

### `disallowedPermissions`
Array of permission names that **cannot** be assigned to roles with this persona. Use this to disable checkboxes in the UI.

### `allowedPermissions`
Array of permission names that **can** be assigned. This is provided for reference but you can also check if a permission is NOT in `disallowedPermissions`.

### `restrictionsByCategory`
Permissions grouped by category with reasons. Useful for:
- Showing tooltips explaining why a permission is disabled
- Grouping restrictions in the UI
- Displaying user-friendly error messages

### `globalRestrictions`
Restrictions that apply to all personas (e.g., multiple dashboards, system permissions).

## Error Responses

### 400 Bad Request
```json
{
  "statusCode": 400,
  "message": "Either persona or baseRoleId must be provided",
  "error": "Bad Request"
}
```

### 404 Not Found
```json
{
  "statusCode": 404,
  "message": "Base role with ID <uuid> not found",
  "error": "Not Found"
}
```

### 400 Bad Request (Invalid Persona)
```json
{
  "statusCode": 400,
  "message": "Invalid persona: invalid. Valid personas are: admin, instructor, coach, learner, superadmin",
  "error": "Bad Request"
}
```

## Integration Tips

1. **Call on Base Role Selection**: When user selects a base role in the role creation form, immediately fetch restrictions
2. **Disable Checkboxes**: Use `disallowedPermissions` array to disable checkboxes
3. **Show Tooltips**: Use `restrictionsByCategory` to show helpful tooltips explaining why permissions are disabled
4. **Validate Before Submit**: Even with disabled checkboxes, validate on submit as a safety measure
5. **Cache Results**: Consider caching restrictions per persona to reduce API calls

## Example Response for Each Persona

### Learner Persona
- **Disallowed**: Account management, role management, RRI_VIEW, course management, learner management, coaching, other dashboards
- **Allowed**: Profile management, RRI_TAKE, course viewing/enrollment, learner dashboard

### Admin Persona
- **Disallowed**: Learner-specific permissions (enroll, take), RRI_TAKE, other dashboards
- **Allowed**: Account management, role management, RRI_VIEW, course management, admin dashboard

### Instructor Persona
- **Disallowed**: Account management, role management, RRI permissions, learner management, learner-specific permissions, other dashboards
- **Allowed**: Course management, content management, assessment management, instructor dashboard

### Coach Persona
- **Disallowed**: Account management, role management, RRI permissions, course/content creation, learner-specific permissions, other dashboards
- **Allowed**: Learner management, course viewing, assessment grading, coaching, coach dashboard

