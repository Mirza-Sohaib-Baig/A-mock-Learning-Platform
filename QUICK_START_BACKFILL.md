# Quick Start: Backfill Classification Details

## Quick Steps

1. **Backup your database** (IMPORTANT!)

2. **Verify your `.env` file has production database credentials:**
   ```env
   DB_HOST=your-production-host
   DB_PORT=5432
   DB_USER=your-db-user
   DB_PASSWORD=your-db-password
   DB_NAME=your-db-name
   ```

3. **Run the script:**
   ```bash
   npx ts-node src/scripts/backfill-rq-classification-details.ts
   ```

4. **Verify the results:**
   - Check the summary output
   - Test the API with a completed assessment response ID
   - Verify the new fields appear in the response

## What Gets Updated

The script updates the `domain_scores` JSONB field in the `rq_assessment_response` table for all completed assessments, adding:
- `your_result`
- `how_others_may_see_you`
- `quick_tip`

## Safety

- ✅ Idempotent (safe to run multiple times)
- ✅ Only updates records that don't already have the fields
- ✅ Skips records with errors and continues
- ✅ Shows progress and summary

## Full Documentation

See `BACKFILL_CLASSIFICATION_DETAILS_GUIDE.md` for complete documentation.

