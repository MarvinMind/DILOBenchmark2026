# D1 Database Setup Instructions

## Overview
This application now uses Cloudflare D1 for persistent storage of benchmark data. Follow these steps to set up the database.

## Step 1: Create D1 Database via Cloudflare Dashboard

Since the API token doesn't have sufficient permissions, create the database manually:

1. Go to https://dash.cloudflare.com
2. Navigate to **Workers & Pages** → **D1 SQL Database**
3. Click **Create database**
4. Name: `webapp-benchmarks`
5. Click **Create**
6. **IMPORTANT**: Copy the **Database ID** (looks like: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`)

## Step 2: Update wrangler.jsonc

Edit `wrangler.jsonc` and replace the placeholder with your Database ID:

```jsonc
{
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "webapp-benchmarks",
      "database_id": "PASTE_YOUR_DATABASE_ID_HERE"  ← Replace this
    }
  ]
}
```

## Step 3: Run Database Migration

Apply the database schema locally for development:

```bash
npx wrangler d1 migrations apply webapp-benchmarks --local
```

Apply the database schema to production:

```bash
npx wrangler d1 migrations apply webapp-benchmarks
```

## Step 4: Verify Database Setup

Test the database locally:

```bash
npx wrangler d1 execute webapp-benchmarks --local --command="SELECT COUNT(*) FROM benchmarks"
```

Should return: `COUNT(*): 0` (empty database)

## Step 5: Deploy to Production

```bash
npm run build
npx wrangler pages deploy dist --project-name webapp
```

## Database Schema

The `benchmarks` table includes:
- **Metadata**: type, file, region, country, date, stream, industry1, industry2, path
- **Value Added**: va, bva, nva
- **Supervision**: as_val, ps, tr, ad, mw, tl, av, br
- **Process**: pr, ro, do_val
- **Sales**: sk, mk, co
- **Calculated**: work, study
- **Timestamps**: created_at

## API Endpoints

- **GET** `/api/benchmarks` - Fetch all benchmarks from D1
- **POST** `/api/benchmarks` - Save benchmarks to D1 (bulk insert)
- **DELETE** `/api/benchmarks/:id` - Delete a specific benchmark
- **DELETE** `/api/benchmarks` - Clear all benchmarks (admin only)

## Workflow After Setup

1. **AI Import** → Upload DILO Excel files
2. **Process with AI** → Extract data
3. **Append to Database** → Saves to D1 permanently ✅
4. **Data persists** across sessions, refreshes, and deployments ✅

## Troubleshooting

**Error: "Database not configured"**
- Check that `database_id` in `wrangler.jsonc` is correct
- Verify database exists in Cloudflare dashboard

**Error: "table benchmarks does not exist"**
- Run migration: `npx wrangler d1 migrations apply webapp-benchmarks`

**Local Development:**
```bash
# Use local D1 database for development
npm run dev
# or
npx wrangler pages dev dist --d1=webapp-benchmarks --local
```

## Migration Files

Location: `/migrations/0001_create_benchmarks_table.sql`

This file contains the table schema and indexes. Do not modify unless you need to change the database structure.

## Benefits of D1 Database

✅ **Persistent storage** - Data survives refreshes and restarts
✅ **Serverless** - No server management required
✅ **Global edge** - Fast access worldwide
✅ **Free tier** - Generous limits for this use case
✅ **SQL queries** - Familiar database operations
✅ **Automatic backups** - Cloudflare handles backups

## Next Steps

After setting up D1:
1. Remove the CSV backup/restore buttons (no longer needed)
2. Data will persist automatically
3. No more data loss!
