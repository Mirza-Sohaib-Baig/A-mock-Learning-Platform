# Permission Restrictions API - Quick Reference

## Endpoint

```
GET /api/roles/permission-restrictions?persona=learner
GET /api/roles/permission-restrictions?baseRoleId=<uuid>
```

## Quick Example

```bash
# Get restrictions for learner persona
curl -X GET 'http://localhost:4000/api/roles/permission-restrictions?persona=learner' \
  -H 'Authorization: Bearer <token>'
```

## Response Structure

Response is automatically wrapped by ResponseInterceptor and uses nested module/function/action structure (matching whoami API format):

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

## Frontend Integration

```typescript
// When base role is selected
const response = await fetch(
  `/api/roles/permission-restrictions?baseRoleId=${baseRoleId}`
);
const result = await response.json();
const restrictions = result.data; // Extract data from wrapped response

// Enable/disable checkboxes based on allowed permissions
// permission structure: { module: "User", function: "Account", action: "View" }
permissions.forEach(permission => {
  const isAllowed = 
    restrictions.allowedPermissions[permission.module]?.[permission.function]?.[permission.action] === true;
  // Set checkbox enabled/disabled state based on isAllowed
});
```

## Use Cases

1. **Disable Checkboxes**: Use `disallowedPermissions` array
2. **Show Tooltips**: Use `restrictionsByCategory` for reasons
3. **Prevent Selection**: Validate before allowing permission selection
4. **User Feedback**: Show why permissions are disabled

