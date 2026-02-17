# My Learner API – DB debug queries

`userId` replace karo agar alag learner check karna ho. Default: `30d0be7f-ca53-4ddf-8942-50fae96a6ce4`

---

## 1. Learner ki organizations (sab + active filter)

```sql
-- Sab orgs is user ki
SELECT user_id, organization_id, status, LOWER(TRIM(status)) AS status_normalized
FROM user_org
WHERE user_id = '30d0be7f-ca53-4ddf-8942-50fae96a6ce4';

-- Sirf woh orgs jinko backend "active" manta hai (status case-insensitive 'active')
SELECT organization_id, status
FROM user_org
WHERE user_id = '30d0be7f-ca53-4ddf-8942-50fae96a6ce4'
  AND status IS NOT NULL
  AND LOWER(TRIM(status)) = 'active';
```

---

## 2. Enrollments – backend wali logic (course learner ke active org me ya course.organization_id NULL)

Pehle step 1 se active `organization_id`s nikal lo, phir unhe yahan `IN (...)` me daal do. Neeche example me `'org-id-1'`, `'org-id-2'` replace karo.

```sql
-- Replace :learnerActiveOrgIds with actual IDs from query 1 (comma-separated UUIDs in parentheses)
SELECT e.enrollment_id, e.course_id, e.user_id, e.enrollment_status, c.title, c.organization_id
FROM course_enrollments e
INNER JOIN course c ON c.course_id = e.course_id
WHERE e.user_id = '30d0be7f-ca53-4ddf-8942-50fae96a6ce4'
  AND (c.organization_id IS NULL OR c.organization_id IN (
    -- yahan step 1 ke active org IDs paste karo, e.g.:
    -- 'xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx',
    -- 'yyyyyyyy-yyyy-yyyy-yyyy-yyyyyyyyyyyy'
  ))
  AND LOWER(e.enrollment_status) IN ('enrolled', 'completed');
```

**Single query version** (subquery se active orgs use karke):

```sql
SELECT e.enrollment_id, e.course_id, e.user_id, e.enrollment_status, c.title, c.organization_id
FROM course_enrollments e
INNER JOIN course c ON c.course_id = e.course_id
WHERE e.user_id = '30d0be7f-ca53-4ddf-8942-50fae96a6ce4'
  AND (
    c.organization_id IS NULL
    OR c.organization_id IN (
      SELECT organization_id
      FROM user_org
      WHERE user_id = '30d0be7f-ca53-4ddf-8942-50fae96a6ce4'
        AND status IS NOT NULL
        AND LOWER(TRIM(status)) = 'active'
    )
  )
  AND LOWER(e.enrollment_status) IN ('enrolled', 'completed');
```

---

## 3. Learner ki saari enrollments (bina org filter – fallback)

```sql
SELECT e.enrollment_id, e.course_id, e.user_id, e.enrollment_status, c.title, c.organization_id
FROM course_enrollments e
INNER JOIN course c ON c.course_id = e.course_id
WHERE e.user_id = '30d0be7f-ca53-4ddf-8942-50fae96a6ce4'
  AND LOWER(e.enrollment_status) IN ('enrolled', 'completed');
```

---

## Summary

| Query | Purpose |
|-------|--------|
| 1 | Dekhna user_org me user hai ya nahi, status kya hai, kaun se org IDs "active" hain |
| 2 | Backend jaisi filter: enrollments jahan course us learner ke active org me hai ya course.organization_id NULL |
| 3 | Sirf yeh check: is user ki koi bhi enrolled/completed enrollments hain ya nahi |

Agar **query 1** se 0 active orgs aaye → error: "Learner has no active organization."  
Agar **query 2** se 0 rows aur **query 3** se 1+ rows → course ka `organization_id` learner ke active orgs me nahi hai (backend ab fallback use karke query 3 jaisa data use karega).  
Agar **query 2 aur 3** dono se 0 rows → error: "Learner has no enrollments in courses under their active organization."
