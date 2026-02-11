#!/bin/bash
# EMERGENCY DATABASE RECOVERY SCRIPT
# Restores the deleted webapp-benchmarks database

set -e  # Exit on error

echo "🆘 DILO Benchmarking Platform - Database Recovery"
echo "=================================================="
echo ""

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}Step 1: Creating new D1 database${NC}"
echo "Running: wrangler d1 create webapp-benchmarks"
echo ""

# Create new database and capture the output
CREATE_OUTPUT=$(wrangler d1 create webapp-benchmarks 2>&1)
echo "$CREATE_OUTPUT"

# Extract new database ID from output
NEW_DB_ID=$(echo "$CREATE_OUTPUT" | grep "database_id" | grep -oE "[a-f0-9]{8}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{4}-[a-f0-9]{12}")

if [ -z "$NEW_DB_ID" ]; then
    echo -e "${RED}❌ Failed to create database or extract ID${NC}"
    echo "Please create database manually in Cloudflare Dashboard"
    exit 1
fi

echo -e "${GREEN}✅ New database created with ID: $NEW_DB_ID${NC}"
echo ""

echo -e "${YELLOW}Step 2: Updating wrangler.jsonc${NC}"
# Backup original
cp wrangler.jsonc wrangler.jsonc.backup
echo "Backup created: wrangler.jsonc.backup"

# Update database_id in wrangler.jsonc
sed -i "s/30092dbf-fb94-4094-b178-9c5096787fea/$NEW_DB_ID/g" wrangler.jsonc
echo -e "${GREEN}✅ Updated wrangler.jsonc with new database ID${NC}"
echo ""

echo -e "${YELLOW}Step 3: Creating database tables${NC}"
echo "Running migrations..."
wrangler d1 migrations apply webapp-benchmarks --remote

if [ $? -ne 0 ]; then
    echo -e "${RED}❌ Migration failed. Trying manual table creation...${NC}"
    
    # Fallback: Create tables manually
    wrangler d1 execute webapp-benchmarks --remote --file=migrations/0001_create_benchmarks_table.sql
    wrangler d1 execute webapp-benchmarks --remote --file=migrations/0002_create_users_table.sql
fi

echo -e "${GREEN}✅ Database tables created${NC}"
echo ""

echo -e "${YELLOW}Step 4: Restoring DILO benchmark data${NC}"
echo "Importing 2,237 DILO records (this may take a few minutes)..."

# Import all batch files
BATCH_COUNT=0
for batch_file in import_sql/batch_*.sql; do
    if [ -f "$batch_file" ]; then
        echo "Importing $(basename $batch_file)..."
        wrangler d1 execute webapp-benchmarks --remote --file="$batch_file"
        BATCH_COUNT=$((BATCH_COUNT + 1))
    fi
done

echo -e "${GREEN}✅ Imported $BATCH_COUNT batches of DILO data${NC}"
echo ""

echo -e "${YELLOW}Step 5: Creating default users${NC}"
wrangler d1 execute webapp-benchmarks --remote --command="
INSERT INTO users (username, password, password_hash, role, is_admin, full_name, is_active) 
VALUES 
  ('admin', 'admin123', 'admin123', 'Administrator', 1, 'Admin User', 1),
  ('boss', 'boss123', 'boss123', 'Senior Consultant', 0, 'Keith Symondson', 1),
  ('consultant', 'consult123', 'consult123', 'Consultant', 0, 'Jane Smith', 1);
"
echo -e "${GREEN}✅ Default users created${NC}"
echo ""

echo -e "${YELLOW}Step 6: Verifying recovery${NC}"
echo "Checking benchmark count..."
BENCHMARK_COUNT=$(wrangler d1 execute webapp-benchmarks --remote --command="SELECT COUNT(*) as count FROM benchmarks;" --json | grep -o '"count":[0-9]*' | grep -o '[0-9]*')
echo "Benchmarks in database: $BENCHMARK_COUNT"

echo "Checking user count..."
USER_COUNT=$(wrangler d1 execute webapp-benchmarks --remote --command="SELECT COUNT(*) as count FROM users;" --json | grep -o '"count":[0-9]*' | grep -o '[0-9]*')
echo "Users in database: $USER_COUNT"

if [ "$BENCHMARK_COUNT" -gt 2000 ] && [ "$USER_COUNT" -eq 3 ]; then
    echo -e "${GREEN}✅ Database verification successful!${NC}"
else
    echo -e "${YELLOW}⚠️  Verification incomplete. Check counts above.${NC}"
fi
echo ""

echo -e "${YELLOW}Step 7: Rebuilding and redeploying${NC}"
echo "Running: npm run build"
npm run build

echo "Committing changes..."
git add wrangler.jsonc
git commit -m "RECOVERY: Update database ID after deletion incident"

echo "Deploying to Cloudflare Pages..."
git push origin main

echo ""
echo -e "${GREEN}✅ RECOVERY COMPLETE!${NC}"
echo ""
echo "=================================================="
echo "Recovery Summary:"
echo "- Old database ID: 30092dbf-fb94-4094-b178-9c5096787fea"
echo "- New database ID: $NEW_DB_ID"
echo "- Benchmarks restored: $BENCHMARK_COUNT"
echo "- Users created: $USER_COUNT"
echo ""
echo "Next steps:"
echo "1. Wait 2-3 minutes for Cloudflare Pages deployment"
echo "2. Test site: https://dilo-benchmarking-platform.pages.dev"
echo "3. Check health: curl https://dilo-benchmarking-platform.pages.dev/health"
echo "4. Test login with: admin / admin123"
echo ""
echo -e "${YELLOW}⚠️  IMPORTANT: Set up automated backups to prevent future data loss!${NC}"
echo "See: EMERGENCY_DATABASE_RECOVERY.md for backup setup"
echo "=================================================="
