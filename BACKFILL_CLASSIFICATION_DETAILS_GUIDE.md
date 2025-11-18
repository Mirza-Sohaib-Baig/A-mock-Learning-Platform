# Backfill RQ Classification Details - Production Guide

## Overview
This guide explains how to backfill existing RQ assessment responses in your production database with the new classification details fields (`your_result`, `how_others_may_see_you`, `quick_tip`).

## What This Script Does

The script will:
1. Find all completed RQ assessment responses in the database
2. Check if they already have classification details (skip if they do)
3. For responses without classification details, add them based on:
   - Section name (e.g., "Voice & Contribution")
   - Classification level (Low/Developing/Strong → Low/Medium/High)
4. Update the `domain_scores` JSONB field in the database

## Prerequisites

1. **Database Connection**: Make sure your `.env` file has the correct production database credentials:
   ```env
   DB_HOST=your-production-host
   DB_PORT=5432
   DB_USER=your-db-user
   DB_PASSWORD=your-db-password
   DB_NAME=your-db-name
   ```

2. **Backup**: ⚠️ **IMPORTANT**: Always backup your production database before running this script!

## Running the Script

### Option 1: Using npm/ts-node (Recommended)

```bash
# Make sure you're in the project root
cd /Users/macbook/stellar-lms-backend

# Install dependencies if needed
npm install

# Run the script
npx ts-node src/scripts/backfill-rq-classification-details.ts
```

### Option 2: Compile and Run

```bash
# Compile TypeScript
npm run build

# Run the compiled JavaScript
node dist/scripts/backfill-rq-classification-details.js
```

### Option 3: Using tsx (if installed)

```bash
tsx src/scripts/backfill-rq-classification-details.ts
```

## What to Expect

The script will output progress information:

```
Connecting to database...
Connected to database successfully!
Finding completed RQ assessment responses...
Found 150 completed responses
Updated 10 responses...
Updated 20 responses...
...

=== Backfill Summary ===
Total responses found: 150
Successfully updated: 145
Skipped (already updated or no scores): 3
Errors: 2
========================

Backfill completed successfully!
```

## Safety Features

1. **Idempotent**: The script checks if classification details already exist and skips those records
2. **Error Handling**: Individual record errors won't stop the entire process
3. **Progress Logging**: Shows progress every 10 updates
4. **Summary Report**: Provides a complete summary at the end

## Verification

After running the script, you can verify the updates by:

### 1. Check a few records manually:

```sql
SELECT 
  response_id,
  domain_scores->'Voice & Contribution'->>'your_result' as your_result,
  domain_scores->'Voice & Contribution'->>'how_others_may_see_you' as how_others_see_you,
  domain_scores->'Voice & Contribution'->>'quick_tip' as quick_tip
FROM rq_assessment_response
WHERE status = 'completed'
LIMIT 5;
```

### 2. Test the API:

```bash
# Get scores for a completed assessment
curl -X GET \
  'https://your-api-domain.com/rq-resilience/learner/responses/RESPONSE_ID/scores' \
  -H 'Authorization: Bearer YOUR_TOKEN'
```

You should see the new fields in the response:
```json
{
  "domainScores": {
    "Voice & Contribution": {
      "rawScore": 7.1,
      "percentage": 71.0,
      "classification": "Strong",
      "definition": "The confidence to speak up and share ideas.",
      "your_result": "You confidently voice your ideas and encourage others to do the same.",
      "how_others_may_see_you": "Proactive, engaged, and a positive contributor.",
      "quick_tip": "Use your confidence to draw quieter voices into the conversation."
    }
  }
}
```

## Troubleshooting

### Error: "Cannot connect to database"
- Check your `.env` file has correct database credentials
- Verify database is accessible from your network
- Check firewall rules

### Error: "No responses found"
- This is normal if there are no completed assessments yet
- The script will complete successfully with 0 updates

### Error: "TypeORM entity not found"
- Make sure you've built the project: `npm run build`
- Check that entity files are in the correct location

### Some records show errors
- Check the error messages in the console
- Common issues:
  - Invalid JSON in domain_scores
  - Missing section titles
  - Invalid classification values

## Rollback (If Needed)

If you need to rollback the changes, you can remove the new fields using SQL:

```sql
-- Remove classification details from all responses
UPDATE rq_assessment_response
SET domain_scores = (
  SELECT jsonb_object_agg(
    key,
    value - 'your_result' - 'how_others_may_see_you' - 'quick_tip'
  )
  FROM jsonb_each(domain_scores)
)
WHERE status = 'completed'
AND domain_scores IS NOT NULL;
```

**Note**: This will remove the fields but won't affect the API - it will still dynamically add them when retrieving data.

## Performance Considerations

- The script processes records one at a time to avoid memory issues
- For large databases (1000+ responses), this may take a few minutes
- The script is safe to run multiple times (idempotent)

## Production Checklist

Before running in production:

- [ ] Backup the database
- [ ] Verify `.env` has production credentials
- [ ] Test on a staging environment first (if available)
- [ ] Run during low-traffic period (optional, but recommended)
- [ ] Monitor the script output for errors
- [ ] Verify a few records after completion
- [ ] Test the API to ensure fields are returned correctly

## Support

If you encounter issues:
1. Check the error messages in the console
2. Verify database connectivity
3. Check that all dependencies are installed
4. Review the script logs for specific record errors

## Notes

- The script only updates completed assessments
- In-progress assessments will get the fields automatically when submitted
- The API will dynamically add these fields for old records even if not backfilled (but backfilling improves performance)

