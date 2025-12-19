# RRI Organization Assignment Analysis

## Current Behavior

### If RRI Assessment is NOT Assigned to an Organization

**For Learners:**
- ❌ **Will NOT see the assessment** in `getAvailableAssessmentsForLearner()`
- The code filters assessments by organization membership or course enrollment
- If assessment has no organization assignment (`organizationId = null` and no `assessmentOrganizations`), learners won't see it
- **Location**: `src/modules/rq-resilience/services/rq-resilience.service.ts:1882-1883`
  ```typescript
  // If user has no organization and no course enrollments, return empty array
  if (conditions.length === 0) {
    return [];
  }
  ```

**For Admins:**
- ❌ **Will NOT see the assessment** in `getAllAssessments()`
- The code filters assessments by organization for non-superadmin, non-learner users
- If assessment has no organization assignment, admins won't see it
- **Location**: `src/modules/rq-resilience/services/rq-resilience.service.ts:145-157`
  ```typescript
  if (userOrganizationIds.length === 0) {
    // No access for users without org
    queryBuilder.andWhere('1 = 0');
  } else {
    // Check both single organizationId and many-to-many relationship
    queryBuilder.andWhere(
      '(assessment.organizationId IN (:...organizationIds) OR assessmentOrganizations.organizationId IN (:...organizationIds))',
      { organizationIds: validOrgIds },
    );
  }
  ```

**For Superadmins:**
- ✅ **Will see all assessments** (no filtering applied)

## Will It Break Something?

### Potential Issues:

1. **Learners cannot take unassigned RRI assessments**
   - If an RRI assessment is created but not assigned to any organization, learners won't be able to see or take it
   - This could be intentional (assessments must be assigned before use) or a bug

2. **Admins cannot view unassigned RRI assessments**
   - Admins with `RRI_VIEW` permission won't see assessments without organization assignment
   - This might be a problem if admins need to manage assessments before assigning them

3. **Assessment Creation Flow**
   - When creating an RRI assessment, if `organizationId` is not set, it might not be visible to anyone except superadmin
   - This could break the workflow if admins need to create and then assign assessments

## Recommendations

### Option 1: Allow Admins to See Unassigned Assessments
Modify `getAllAssessments()` to allow admins to see assessments with `organizationId = null`:

```typescript
// For admins, also show assessments without organization assignment
if (TenantFilterUtils.isAdmin(user)) {
  queryBuilder.orWhere('assessment.organizationId IS NULL');
}
```

### Option 2: Require Organization Assignment on Creation
Enforce that RRI assessments must be assigned to at least one organization when created.

### Option 3: Allow Global Assessments
Create a special "global" organization or allow assessments without organization to be visible to all users in the system.

## Current Code Behavior Summary

| User Type | Can See Unassigned RRI? | Can Take Unassigned RRI? |
|-----------|------------------------|-------------------------|
| Superadmin | ✅ Yes | ✅ Yes |
| Admin | ❌ No | ❌ No |
| Instructor | ❌ No | ❌ No |
| Coach | ❌ No | ❌ No |
| Learner | ❌ No | ❌ No |

## Conclusion

**Yes, it could break something** if:
- Admins need to view/manage assessments before assigning them to organizations
- Learners need to take assessments that haven't been assigned yet
- The workflow expects assessments to be usable immediately after creation

**It won't break** if:
- The intended workflow is: Create → Assign to Organization → Then use
- All assessments are always assigned to organizations before use
- Superadmin handles all unassigned assessments

## Recommended Fix

Add logic to allow admins with `RRI_VIEW` permission to see assessments without organization assignment, so they can manage and assign them properly.

