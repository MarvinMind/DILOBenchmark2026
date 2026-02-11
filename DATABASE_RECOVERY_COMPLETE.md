# 🚨 EMERGENCY DATABASE RECOVERY - STEP BY STEP GUIDE

## CURRENT STATUS
- ❌ **D1 database `30092dbf-fb94-4094-b178-9c5096787fea` HAS BEEN DELETED**
- ✅ **Complete backup available: 2,237 DILO records**
- ✅ **Application code is healthy and deployed**
- ✅ **Sessions (KV) still working**

## RECOVERY TIME: 15-20 MINUTES

---

## STEP 1: CREATE NEW D1 DATABASE (3 minutes)

1. Go to Cloudflare Dashboard:
   ```
   https://dash.cloudflare.com/64eafbdb81651010ebdd24644fa3e2fd/workers-and-pages/d1
   ```

2. Click **"Create database"**

3. Name it: `webapp-benchmarks`

4. **IMPORTANT: Copy the new Database ID** (it will look like: `xxxxxxxx-xxxx-xxxx-xxxx-xxxxxxxxxxxx`)

5. Keep the Console tab open - you'll use it in Step 2

---

## STEP 2: CREATE TABLES (5 minutes)

In the D1 Console for your NEW `webapp-benchmarks` database, run these SQL commands **ONE BY ONE**:

### 2.1 Create Benchmarks Table

```sql
CREATE TABLE IF NOT EXISTS benchmarks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  type TEXT NOT NULL,
  file TEXT NOT NULL,
  region TEXT,
  country TEXT,
  date TEXT,
  stream TEXT,
  industry1 TEXT,
  industry2 TEXT,
  path TEXT,
  va REAL,
  bva REAL,
  nva REAL,
  as_val REAL,
  ps REAL,
  tr REAL,
  ad REAL,
  mw REAL,
  tl REAL,
  av REAL,
  br REAL,
  pr REAL,
  ro REAL,
  do_val REAL,
  work TEXT,
  study TEXT,
  sk REAL,
  mk REAL,
  co REAL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

✅ Expected: `Success: 1 command executed`

### 2.2 Create Users Table

```sql
CREATE TABLE users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL,
  full_name TEXT NOT NULL,
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

✅ Expected: `Success: 1 command executed`

### 2.3 Create Indexes

```sql
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_is_active ON users(is_active);
```

✅ Expected: `Success: 2 commands executed`

### 2.4 Insert Default Users

```sql
INSERT INTO users (username, password, role, full_name, is_active) 
VALUES 
  ('admin', 'admin123', 'Administrator', 'Admin User', 1),
  ('boss', 'boss123', 'Senior Consultant', 'Keith Symondson', 1),
  ('consultant', 'consult123', 'Consultant', 'Jane Smith', 1);
```

✅ Expected: `Success: 3 rows inserted`

### 2.5 Verify Users

```sql
SELECT * FROM users;
```

✅ Expected: See 3 users (admin, boss, consultant)

---

## STEP 3: RESTORE BENCHMARK DATA (5 minutes)

**IMPORTANT: The complete SQL file with 2,237 DILO records is located at:**

```
/home/user/webapp/import_sql/
```

**You have TWO options:**

### Option A: Import via Wrangler (PREFERRED if auth works)

I'll try this from the sandbox:

```bash
cd /home/user/webapp
npx wrangler d1 execute webapp-benchmarks --file=/tmp/complete_benchmark_restore.sql --remote
```

### Option B: Import via Cloudflare Dashboard

1. Download the SQL files from the sandbox
2. Use the D1 Console "Import" feature
3. Upload each batch file (`batch_001.sql` through `batch_022.sql`)

---

## STEP 4: UPDATE WRANGLER CONFIGURATION (2 minutes)

After creating the new database, update `wrangler.jsonc` with the NEW Database ID:

```jsonc
{
  "d1_databases": [
    {
      "binding": "DB",
      "database_name": "webapp-benchmarks",
      "database_id": "NEW-DATABASE-ID-HERE"  // ← Replace with the ID from Step 1
    }
  ]
}
```

---

## STEP 5: DEPLOY UPDATED CONFIGURATION (3 minutes)

```bash
cd /home/user/webapp
npm run build
npx wrangler pages deploy dist --project-name dilo-benchmarking-platform
```

---

## STEP 6: VERIFY RECOVERY (2 minutes)

### 6.1 Check Health Endpoint

```bash
curl https://dilo-benchmarking-platform.pages.dev/health | python3 -m json.tool
```

✅ Expected:
```json
{
  "status": "healthy",
  "checks": {
    "database": {
      "status": "pass",
      "benchmark_records": 2237
    },
    "users": {
      "status": "pass",
      "active_users": 3
    }
  }
}
```

### 6.2 Test Login

```
URL: https://dilo-benchmarking-platform.pages.dev
Username: admin
Password: admin123
```

✅ Expected: Successful login, see Admin Panel tab

### 6.3 Verify Data

1. Go to **Work Category Analysis** tab
2. Charts should display benchmark data
3. Check **Admin Panel** → should see 3 users

---

## RECOVERY FILES LOCATION

All backup files are in the sandbox:

```
/home/user/webapp/import_sql/batch_001.sql through batch_022.sql  (2,237 records)
/tmp/complete_benchmark_restore.sql  (consolidated file)
/home/user/webapp/.wrangler/state/v3/d1/  (local SQLite backup)
```

---

## IF WRANGLER AUTH FAILS

If you get authentication errors with wrangler commands, you can:

1. **Use the Cloudflare Dashboard exclusively** (slower but guaranteed to work)
2. **Fix the API token:**
   - Go to: https://dash.cloudflare.com/profile/api-tokens
   - Edit your token to include:
     - ✅ Account → D1 → Edit
     - ✅ Account → Account Settings → Read
     - ✅ User → User Details → Read

---

## AUTOMATED BACKUP GOING FORWARD

To prevent this from happening again:

1. **Set up UptimeRobot** monitoring (see `UPTIMEROBOT_QUICK_SETUP.md`)
2. **Enable automated exports** - I'll create a backup script
3. **Document the recovery process** (this file!)

---

## WHAT CAUSED THIS?

Possible causes:
1. **Manual deletion** (accidental)
2. **Cloudflare account issue** (billing, limits)
3. **API operation gone wrong** (wrangler bug)
4. **Cloudflare infrastructure issue** (rare)

**Action:** Check your Cloudflare account for:
- Recent activity logs
- Billing status
- D1 usage quotas

---

## NEXT STEPS AFTER RECOVERY

1. ✅ Verify all 2,237 records are present
2. ✅ Test login with all 3 user accounts
3. ✅ Test Admin Panel functionality
4. ✅ Set up UptimeRobot monitoring
5. ✅ Create automated backup script
6. ✅ Document incident for future reference

---

## SUPPORT

If you encounter issues during recovery:
1. Take screenshots of any error messages
2. Note which step you're on
3. Check the health endpoint output
4. I'm here to help!

---

**Last Updated:** 2026-02-11
**Recovery Status:** Ready to execute
**Estimated Time:** 15-20 minutes
