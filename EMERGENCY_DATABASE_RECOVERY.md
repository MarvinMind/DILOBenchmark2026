# 🆘 EMERGENCY DATABASE RECOVERY

## 🚨 SITUATION

**D1 Database Deleted**: `webapp-benchmarks` (ID: 30092dbf-fb94-4094-b178-9c5096787fea)

**Error Message**: `D1_ERROR: D1 database 30092dbf-fb94-4094-b178-9c5096787fea has been deleted.`

**Impact**:
- ❌ App is down
- ❌ 2,240 DILO records lost
- ❌ All users lost

---

## 🔍 STEP 1: VERIFY DELETION

### Check Cloudflare Dashboard:

1. Go to: https://dash.cloudflare.com/64eafbdb81651010ebdd24644fa3e2fd/workers-and-pages/d1

2. Look for `webapp-benchmarks` database

3. Check status:
   - **Not listed** → Database completely deleted
   - **Listed but grayed out** → Database marked for deletion
   - **Listed and active** → Configuration issue (not deletion)

---

## 💾 STEP 2: CHECK FOR BACKUPS

### A. Check Local Development Database

If you ever ran the app locally with `--local` flag:

```bash
# Check if local database exists
ls -la /home/user/webapp/.wrangler/state/v3/d1/

# If file exists, it might have a copy of the data
# File name format: miniflare-D1DatabaseObject-{uuid}.sqlite
```

### B. Check Project Backups

```bash
# Check if ProjectBackup was created
# Look for tar.gz files that might contain database exports
ls -la /home/user/webapp/*.tar.gz
ls -la /mnt/aidrive/*.tar.gz
```

### C. Check Database Exports

```bash
# Check if you ever exported the database
ls -la /home/user/webapp/*.sql
ls -la /home/user/webapp/backups/*.sql
```

---

## 🔧 STEP 3: RECOVERY OPTIONS

### Option A: Restore from Backup (If Available)

If you found a backup SQL file or local database:

```bash
# 1. Create new D1 database
cd /home/user/webapp
wrangler d1 create webapp-benchmarks

# Output will show:
# ✅ Successfully created DB 'webapp-benchmarks'
# Created your database using D1's new storage backend.
#  [[d1_databases]]
#  binding = "DB"
#  database_name = "webapp-benchmarks"
#  database_id = "NEW-DATABASE-ID-HERE"

# 2. Copy the NEW database_id

# 3. Update wrangler.jsonc
# Replace old database_id with new one:
# "database_id": "NEW-DATABASE-ID-HERE"

# 4. If you have a backup SQL file:
wrangler d1 execute webapp-benchmarks --file=backup.sql --remote

# 5. Rebuild and redeploy
npm run build
git add wrangler.jsonc
git commit -m "Update database ID after recovery"
git push origin main
```

---

### Option B: Recreate Database from Scratch (No Backup)

If no backup exists, you'll need to recreate and re-import data:

```bash
# 1. Create new D1 database
cd /home/user/webapp
wrangler d1 create webapp-benchmarks

# 2. Update wrangler.jsonc with new database_id

# 3. Create tables
wrangler d1 execute webapp-benchmarks --remote --command="
CREATE TABLE IF NOT EXISTS benchmarks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  TYPE TEXT,
  FILE TEXT,
  REGION TEXT,
  COUNTRY TEXT,
  DATE TEXT,
  STREAM TEXT,
  'INDUSTRY 1' TEXT,
  'INDUSTRY 2' TEXT,
  PATH TEXT,
  VA REAL,
  BVA REAL,
  NVA REAL,
  AS REAL,
  PS REAL,
  TR REAL,
  AD REAL,
  MW REAL,
  TL REAL,
  AV REAL,
  BR REAL,
  PR REAL,
  RO REAL,
  DO REAL,
  WORK REAL,
  STUDY REAL,
  SK REAL,
  MK REAL,
  CO REAL,
  SL REAL,
  QL REAL,
  PL REAL,
  SC REAL,
  TE REAL,
  ME REAL,
  RC REAL,
  SU REAL
);

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password TEXT,
  password_hash TEXT,
  role TEXT,
  is_admin INTEGER DEFAULT 0,
  full_name TEXT,
  is_active INTEGER DEFAULT 1,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_benchmarks_type ON benchmarks(TYPE);
CREATE INDEX idx_benchmarks_region ON benchmarks(REGION);
CREATE INDEX idx_benchmarks_country ON benchmarks(COUNTRY);
CREATE INDEX idx_benchmarks_industry ON benchmarks('INDUSTRY 1');
CREATE INDEX idx_users_username ON users(username);
CREATE INDEX idx_users_is_active ON users(is_active);
"

# 4. Insert default users
wrangler d1 execute webapp-benchmarks --remote --command="
INSERT INTO users (username, password, password_hash, role, is_admin, full_name, is_active) 
VALUES 
  ('admin', 'admin123', 'admin123', 'Administrator', 1, 'Admin User', 1),
  ('boss', 'boss123', 'boss123', 'Senior Consultant', 0, 'Keith Symondson', 1),
  ('consultant', 'consult123', 'consult123', 'Consultant', 0, 'Jane Smith', 1);
"

# 5. Re-import historical DILO data
# You'll need to manually re-upload the 2,240 DILO records
# Or restore from the original Excel files using AI Import feature

# 6. Rebuild and redeploy
npm run build
git add wrangler.jsonc
git commit -m "Recreate database after deletion"
git push origin main
```

---

## 📊 STEP 4: VERIFY RECOVERY

After recreating the database:

```bash
# 1. Check database exists
wrangler d1 list

# 2. Check tables were created
wrangler d1 execute webapp-benchmarks --remote --command="
SELECT name FROM sqlite_master WHERE type='table';
"

# 3. Check users exist
wrangler d1 execute webapp-benchmarks --remote --command="
SELECT * FROM users;
"

# 4. Check health endpoint
curl https://dilo-benchmarking-platform.pages.dev/health | jq

# Should show:
# "status": "healthy"
# "database": {"status": "pass"}
# "users": {"status": "pass", "active_users": 3}

# 5. Test login
curl -X POST https://dilo-benchmarking-platform.pages.dev/api/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

---

## 🔒 STEP 5: PREVENT FUTURE LOSS

### A. Set Up Automated Backups

**Create a backup script:**

```bash
#!/bin/bash
# backup-database.sh

DATE=$(date +%Y%m%d_%H%M%S)
BACKUP_DIR="/home/user/webapp/backups"
mkdir -p $BACKUP_DIR

# Export benchmarks table
wrangler d1 export webapp-benchmarks \
  --output="$BACKUP_DIR/benchmarks_$DATE.sql" \
  --remote

# Export users table
wrangler d1 execute webapp-benchmarks --remote --command="
SELECT * FROM users;
" > "$BACKUP_DIR/users_$DATE.json"

echo "Backup completed: $BACKUP_DIR"

# Copy to AI Drive for safekeeping
cp "$BACKUP_DIR/benchmarks_$DATE.sql" /mnt/aidrive/backups/
cp "$BACKUP_DIR/users_$DATE.json" /mnt/aidrive/backups/

echo "Backup copied to AI Drive"
```

**Set up weekly backups:**
- Run backup script every Sunday
- Store backups in AI Drive (`/mnt/aidrive/backups/`)
- Keep last 4 weeks of backups

### B. Enable Cloudflare Protection

1. **Pin the database** (if Cloudflare offers this feature)
2. **Add recovery contact** in Cloudflare account settings
3. **Document database ID** in multiple places:
   - Project README
   - Team documentation
   - Recovery runbook

### C. Monitor Database Health

Add database existence check to health endpoint:
```typescript
// Already implemented in our health check
"database": {
  "status": "fail",
  "message": "D1 database has been deleted"
}
```

UptimeRobot will alert you immediately if this happens again.

---

## 📝 INCIDENT REPORT TEMPLATE

After recovery, document the incident:

```markdown
## Incident: D1 Database Deletion

**Date**: 2026-02-11
**Detected**: UptimeRobot alert
**Impact**: Complete app outage, 2,240 records lost
**Root Cause**: [To be determined]
**Recovery Time**: [Time from detection to full recovery]

**Timeline**:
- [Time] Database deleted
- [Time] UptimeRobot alert received
- [Time] Investigation started
- [Time] Recovery initiated
- [Time] New database created
- [Time] Data restored
- [Time] App verified working

**Data Loss**:
- Benchmarks: [Number of records lost]
- Users: [Number of users recreated]
- Sessions: [Not affected - KV storage]

**Actions Taken**:
1. Created new D1 database
2. Updated wrangler.jsonc with new ID
3. Recreated tables
4. Restored users
5. [Re-imported data / Restored from backup]

**Prevention**:
- [ ] Set up automated weekly backups
- [ ] Store backups in AI Drive
- [ ] Document recovery procedure
- [ ] Add backup verification to CI/CD
- [ ] Consider alternative database (if D1 unreliable)
```

---

## 🆘 NEED IMMEDIATE HELP?

### Quick Commands:

```bash
# Check if database exists in Cloudflare
wrangler d1 list

# Create new database
wrangler d1 create webapp-benchmarks

# Check health
curl https://dilo-benchmarking-platform.pages.dev/health

# Test login
curl -X POST https://dilo-benchmarking-platform.pages.dev/api/login \
  -H "Content-Type: application/json" \
  -d '{"username":"admin","password":"admin123"}'
```

### Cloudflare Support:

If database was deleted by Cloudflare error:
1. Open support ticket: https://dash.cloudflare.com/support
2. Reference database ID: `30092dbf-fb94-4094-b178-9c5096787fea`
3. Request recovery or explanation
4. Ask if backups exist

---

## ⚡ FASTEST RECOVERY PATH

**If you have NO backup and need the app running NOW:**

1. Create new database (5 minutes)
2. Update wrangler.jsonc (1 minute)
3. Recreate tables and users (5 minutes)
4. Deploy (2 minutes)
5. Re-import DILOs later via AI Import feature

**Total time: ~13 minutes to restore basic functionality**

Users will need to re-upload their DILO files, but the app will be operational.

---

**Start with Step 1: Verify the deletion in Cloudflare Dashboard**

Report back what you see, and I'll guide you through the recovery!
