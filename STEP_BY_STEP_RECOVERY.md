# 🚀 STEP-BY-STEP DATABASE RECOVERY

## ✅ STEP 1: COMPLETED
You've created the new database:
- **Name**: `dilo_benchmarking`
- **Database ID**: `302a1826-b13b-4630-b78b-7d88a15ab985`
- **Configuration**: ✅ Updated in `wrangler.jsonc`

---

## 📝 STEP 2: CREATE TABLES (Run these in D1 Console)

**Go to your D1 Console:**
https://dash.cloudflare.com/64eafbdb81651010ebdd24644fa3e2fd/workers-and-pages/d1/databases/302a1826-b13b-4630-b78b-7d88a15ab985

Click the **"Console"** tab, then run these commands **ONE BY ONE**:

### Command 1: Create Benchmarks Table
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

✅ **Expected result:** `Success: 1 command executed`

### Command 2: Create Users Table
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

✅ **Expected result:** `Success: 1 command executed`

### Command 3: Create Indexes
```sql
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_is_active ON users(is_active);
```

✅ **Expected result:** `Success: 2 commands executed`

### Command 4: Insert Default Users
```sql
INSERT INTO users (username, password, role, full_name, is_active) 
VALUES 
  ('admin', 'admin123', 'Administrator', 'Admin User', 1),
  ('boss', 'boss123', 'Senior Consultant', 'Keith Symondson', 1),
  ('consultant', 'consult123', 'Consultant', 'Jane Smith', 1);
```

✅ **Expected result:** `Success: 3 rows inserted`

### Command 5: Verify Users Table
```sql
SELECT * FROM users;
```

✅ **Expected result:** You should see 3 rows:
| id | username | password | role | full_name | is_active |
|----|----------|----------|------|-----------|-----------|
| 1 | admin | admin123 | Administrator | Admin User | 1 |
| 2 | boss | boss123 | Senior Consultant | Keith Symondson | 1 |
| 3 | consultant | consult123 | Consultant | Jane Smith | 1 |

---

## 📦 STEP 3: RESTORE BENCHMARK DATA (2,237 records)

You have **TWO OPTIONS** to restore the data:

### OPTION A: D1 Console Import (RECOMMENDED - Easier)

**If your D1 Console has an "Import" or "Execute SQL File" feature:**

1. Look for an **"Import"** button or **"Execute SQL File"** option in the D1 Console
2. Upload this file: You'll need to download it from the sandbox first
3. The file is: `/tmp/complete_benchmark_restore.sql` (926 KB, 2,237 records)

**Note:** I can't directly upload files to Cloudflare from the sandbox. You'll need to either:
- Use Option B (wrangler command below)
- Or manually copy/paste smaller batches

### OPTION B: Wrangler Command (I'll try this now)

Let me attempt to restore using wrangler (may fail due to auth issues, but worth trying):

**I'll run this command for you in the sandbox:**
```bash
npx wrangler d1 execute dilo_benchmarking --remote --file=/tmp/complete_benchmark_restore.sql
```

If this works, all 2,237 records will be imported automatically!

If it fails due to authentication, we'll use **Option C** (manual batch import).

### OPTION C: Manual Batch Import (If A & B fail)

If the above options don't work, you can import the data in smaller batches:

1. Go to D1 Console
2. Copy/paste each batch file content one at a time:
   - `/home/user/webapp/import_sql/batch_001.sql` (~100 records)
   - `/home/user/webapp/import_sql/batch_002.sql` (~100 records)
   - ... (22 files total)

**I can provide you with the content of each batch file if needed.**

---

## 🔄 STEP 4: AFTER DATA IMPORT

### Verify Data Import
Run this in D1 Console:
```sql
SELECT COUNT(*) as total_records FROM benchmarks;
```

✅ **Expected result:** `total_records: 2237`

### Sample Data Check
```sql
SELECT type, file, region, country, stream FROM benchmarks LIMIT 5;
```

✅ **Expected result:** You should see 5 sample DILO records with data

---

## 🚀 STEP 5: REDEPLOY APPLICATION

Once data is imported, I'll:

1. **Build the application** with the new database configuration
2. **Deploy to Cloudflare Pages**
3. **Verify the health endpoint**

**I'll do this automatically after you confirm data import is complete.**

---

## ✅ STEP 6: FINAL VERIFICATION

After redeployment, we'll test:

### 6.1 Health Check
```bash
curl https://dilo-benchmarking-platform.pages.dev/health
```

✅ **Expected:**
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

### 6.2 Login Test
- URL: https://dilo-benchmarking-platform.pages.dev
- Username: `admin`
- Password: `admin123`

✅ **Expected:** Successful login, see dashboard with charts

### 6.3 Data Verification
- Navigate to **Work Category Analysis** tab
- Charts should display all 2,237 benchmark records
- Check **Admin Panel** → should see 3 users

---

## 📊 CURRENT STATUS

| Step | Status | Action |
|------|--------|--------|
| 1. Create Database | ✅ DONE | `dilo_benchmarking` created |
| 2. Create Tables | ⏳ IN PROGRESS | Run SQL commands above |
| 3. Import Data | ⏳ WAITING | 2,237 records ready |
| 4. Update Config | ✅ DONE | `wrangler.jsonc` updated |
| 5. Redeploy | ⏳ WAITING | After data import |
| 6. Verify | ⏳ WAITING | After redeploy |

---

## 🆘 IF YOU GET STUCK

**Tell me:**
1. Which step you're on
2. What error you see (if any)
3. What result you got

**I can:**
- Provide the SQL in smaller chunks
- Help troubleshoot errors
- Try alternative import methods
- Verify your results

---

## 📞 READY FOR NEXT STEP?

**Right now, please:**
1. Go to: https://dash.cloudflare.com/64eafbdb81651010ebdd24644fa3e2fd/workers-and-pages/d1/databases/302a1826-b13b-4630-b78b-7d88a15ab985
2. Click the **"Console"** tab
3. Run Command 1 (Create Benchmarks Table)
4. Tell me if it succeeds or fails

**Then we'll proceed to the remaining commands!**
