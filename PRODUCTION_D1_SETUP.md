# Cloudflare D1 Production Database Setup

## ⚠️ CRITICAL: Manual Steps Required

Due to API authentication restrictions in the sandbox, you need to **manually run the migration in the Cloudflare Dashboard**.

---

## 📋 Step-by-Step Instructions

### Step 1: Access Cloudflare Dashboard

1. Go to: **https://dash.cloudflare.com**
2. Navigate to: **Workers & Pages** → **D1 SQL Database**
3. Find your database: **`webapp-benchmarks`**
4. Click on it to open

---

### Step 2: Run Migration in Console

1. Click on **"Console"** tab
2. Copy the SQL from `MANUAL_MIGRATION.sql` (shown below)
3. Paste into the console
4. Click **"Execute"**

**SQL to Execute:**

```sql
-- Create benchmarks table to store DILO observations
CREATE TABLE IF NOT EXISTS benchmarks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    file TEXT,
    region TEXT,
    country TEXT,
    date TEXT,
    stream TEXT,
    industry1 TEXT,
    industry2 TEXT,
    path TEXT,
    va REAL DEFAULT 0,
    bva REAL DEFAULT 0,
    nva REAL DEFAULT 0,
    as_val REAL DEFAULT 0,
    ps REAL DEFAULT 0,
    tr REAL DEFAULT 0,
    ad REAL DEFAULT 0,
    mw REAL DEFAULT 0,
    tl REAL DEFAULT 0,
    av REAL DEFAULT 0,
    br REAL DEFAULT 0,
    pr REAL DEFAULT 0,
    ro REAL DEFAULT 0,
    do_val REAL DEFAULT 0,
    work REAL DEFAULT 0,
    study REAL DEFAULT 0,
    sk REAL DEFAULT 0,
    mk REAL DEFAULT 0,
    co REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for faster filtering
CREATE INDEX IF NOT EXISTS idx_benchmarks_type ON benchmarks(type);
CREATE INDEX IF NOT EXISTS idx_benchmarks_region ON benchmarks(region);
CREATE INDEX IF NOT EXISTS idx_benchmarks_country ON benchmarks(country);
CREATE INDEX IF NOT EXISTS idx_benchmarks_industry ON benchmarks(industry1);
CREATE INDEX IF NOT EXISTS idx_benchmarks_stream ON benchmarks(stream);
CREATE INDEX IF NOT EXISTS idx_benchmarks_path ON benchmarks(path);
CREATE INDEX IF NOT EXISTS idx_benchmarks_date ON benchmarks(date);
```

---

### Step 3: Verify Table Creation

Run this query in the Console:

```sql
SELECT name FROM sqlite_master WHERE type='table';
```

**Expected Output:** You should see `benchmarks` in the list.

---

### Step 4: Test Empty Table

```sql
SELECT COUNT(*) FROM benchmarks;
```

**Expected Output:** `0` (empty table)

---

### Step 5: Deploy to Production

Now that the database is ready, deploy your application:

```bash
cd /home/user/webapp
npm run build
npx wrangler pages deploy dist --project-name dilo-benchmarking-platform
```

---

## ✅ Verification Steps

After deployment, test the application:

1. **Visit:** https://dilo-benchmarking-platform.pages.dev
2. **Login:** admin / admin123
3. **AI Import Tab:**
   - Upload a DILO Excel file
   - Click "Process with AI"
   - Verify data extraction
4. **Append to Database:**
   - Click "Append to Database"
   - Should save to D1 (no more CSV needed!)
5. **Refresh Browser:**
   - Data should persist (loaded from D1)
6. **Search Clients:**
   - Try searching for a filename/client
   - Should find the appended DILO

---

## 🔍 Troubleshooting

### Issue: Table already exists
**Solution:** Ignore the error or add `IF NOT EXISTS` (already included in SQL above)

### Issue: Migration runs but data doesn't persist
**Check:**
1. Database ID in `wrangler.jsonc` matches dashboard: `30092dbf-fb94-4094-b178-9c5096787fea`
2. Binding name is `DB` (check wrangler.jsonc)
3. Backend uses `c.env.DB` to access database

### Issue: "DB is undefined" error
**Solution:** Ensure you deployed AFTER creating the table:
```bash
npm run build
npx wrangler pages deploy dist --project-name dilo-benchmarking-platform
```

---

## 📊 Database Schema

### Table: `benchmarks`

| Column | Type | Description |
|--------|------|-------------|
| `id` | INTEGER | Primary key (auto-increment) |
| `type` | TEXT | DILO type: Supervision, Process, Sales |
| `file` | TEXT | Original filename |
| `region` | TEXT | Geographic region |
| `country` | TEXT | Country |
| `date` | TEXT | Study date (YYYY-MM-DD) |
| `stream` | TEXT | Work stream/department |
| `industry1` | TEXT | Primary industry |
| `industry2` | TEXT | Secondary industry |
| `path` | TEXT | File path (used for client search) |
| `va` | REAL | Value Added hours |
| `bva` | REAL | Business Value Added hours |
| `nva` | REAL | Non-Value Added hours |
| `as_val` | REAL | Active Supervision/Sales |
| `ps` | REAL | Passive Supervision/Sales |
| `tr` | REAL | Training |
| `ad` | REAL | Administration |
| `mw` | REAL | Manual Work |
| `tl` | REAL | Traveling |
| `av` | REAL | Available |
| `br` | REAL | Break |
| `pr` | REAL | Productive (Process) |
| `ro` | REAL | Routine/Support |
| `do_val` | REAL | Downtime |
| `work` | REAL | Total work hours |
| `study` | REAL | Total study hours |
| `sk` | REAL | Product/Service Related (Sales) |
| `mk` | REAL | Marketing & Merchandising |
| `co` | REAL | Collections & Payments |
| `created_at` | DATETIME | Timestamp |

### Indexes
- `idx_benchmarks_type` - Filter by DILO type
- `idx_benchmarks_region` - Filter by region
- `idx_benchmarks_country` - Filter by country
- `idx_benchmarks_industry` - Filter by industry
- `idx_benchmarks_stream` - Filter by work stream
- `idx_benchmarks_path` - Search by filename/client
- `idx_benchmarks_date` - Filter by date

---

## 🎯 What's Changed

### Before (CSV-based):
1. Upload DILO → Process → Append to memory
2. Refresh browser → ❌ Data lost
3. Need to download/upload CSV manually

### After (D1-based):
1. Upload DILO → Process → Append to D1
2. Refresh browser → ✅ Data persists automatically
3. No CSV backups needed!

---

## 🚀 Next Steps

1. ✅ Database created: `webapp-benchmarks`
2. ✅ Database ID configured: `30092dbf-fb94-4094-b178-9c5096787fea`
3. ✅ Migration SQL ready: `MANUAL_MIGRATION.sql`
4. ⏳ **YOU DO:** Run SQL in Cloudflare Dashboard Console
5. ⏳ **YOU DO:** Deploy to production: `npm run build && npx wrangler pages deploy dist`
6. ✅ Test persistence by refreshing after appending data

---

## 📞 Support

If you encounter issues:
1. Check the database name matches: `webapp-benchmarks`
2. Verify database ID: `30092dbf-fb94-4094-b178-9c5096787fea`
3. Ensure migration SQL ran successfully (check for errors in console)
4. Redeploy after migration: `npm run build && npx wrangler pages deploy dist`

---

**Last Updated:** 2026-01-12
**Database ID:** `30092dbf-fb94-4094-b178-9c5096787fea`
**Project Name:** `dilo-benchmarking-platform`
