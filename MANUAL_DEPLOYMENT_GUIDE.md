# Manual Deployment Guide - DILO Benchmarking Platform

## ⚠️ API Token Permission Issue

The Cloudflare API token in the sandbox environment is missing the required permissions for deployment. You'll need to deploy from your **local machine** or update the API token permissions.

---

## 🚀 Option 1: Deploy from Your Local Machine (RECOMMENDED)

### Prerequisites
- Node.js 18+ installed
- Git installed
- Wrangler CLI installed globally: `npm install -g wrangler`

### Step 1: Clone the Repository

```bash
git clone https://github.com/RenoirGroup/DILOBenchmark2026.git
cd DILOBenchmark2026
```

### Step 2: Install Dependencies

```bash
npm install
```

### Step 3: Authenticate with Cloudflare

```bash
npx wrangler login
```

This will open a browser window for you to authorize Wrangler with your Cloudflare account.

### Step 4: Verify D1 Database Setup

Confirm the migration ran successfully:

```bash
npx wrangler d1 execute webapp-benchmarks --command="SELECT name FROM sqlite_master WHERE type='table';"
```

**Expected output**: Should show `benchmarks` table.

### Step 5: Build the Application

```bash
npm run build
```

### Step 6: Deploy to Production

```bash
npx wrangler pages deploy dist --project-name dilo-benchmarking-platform
```

**Expected output**:
```
✨ Compiled Worker successfully
✨ Uploading...
✨ Deployment complete!
🌍  https://dilo-benchmarking-platform.pages.dev
```

### Step 7: Verify Deployment

Visit: https://dilo-benchmarking-platform.pages.dev

Test:
1. Login: admin / admin123
2. AI Import tab
3. Upload DILO file → Process → Append to Database
4. Refresh browser → Data persists! ✅

---

## 🔧 Option 2: Fix API Token Permissions

If you prefer to deploy from the sandbox, update your Cloudflare API token:

### Step 1: Go to Cloudflare Dashboard

https://dash.cloudflare.com/profile/api-tokens

### Step 2: Find Your API Token

Look for the token used in the sandbox (or create a new one).

### Step 3: Add Required Permissions

The token needs these permissions:

**Account Permissions:**
- Account Settings: Read
- Cloudflare Pages: Edit

**User Permissions:**
- User Details: Read
- Memberships: Read

**Zone Permissions:**
- Workers Scripts: Edit (if using Workers)

### Step 4: Update Token in Sandbox

After updating permissions, reconfigure the sandbox:

```bash
# Call setup_cloudflare_api_key again
# Or manually set:
export CLOUDFLARE_API_TOKEN="your-new-token"
echo "export CLOUDFLARE_API_TOKEN=your-new-token" >> ~/.bashrc
```

### Step 5: Retry Deployment

```bash
cd /home/user/webapp
npm run build
npx wrangler pages deploy dist --project-name dilo-benchmarking-platform
```

---

## 📦 What's Being Deployed

### Files in `dist/` folder:
- `_worker.js` - Compiled Hono backend (86.77 kB)
- `_routes.json` - Routing configuration
- Static assets from `public/static/`

### Cloudflare Configuration:
- **Project Name**: `dilo-benchmarking-platform`
- **Branch**: main
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- **D1 Database**: `webapp-benchmarks` (ID: `30092dbf-fb94-4094-b178-9c5096787fea`)

---

## 🧪 Post-Deployment Testing

### Test 1: Basic Functionality
1. Visit: https://dilo-benchmarking-platform.pages.dev
2. Login: admin / admin123
3. Verify sidebar and filters appear correctly

### Test 2: D1 Database Connection
1. AI Import tab
2. Upload a DILO file
3. Click "Process with AI"
4. Click "Append to Database"
5. **Check browser console for errors**
6. Refresh page
7. **Verify data persists** (loaded from D1)

### Test 3: All DILO Types
1. Upload Supervision DILO → Should extract AS, PS, TR, AD, MW, TL, AV
2. Upload Process DILO → Should extract VA, BVA, NVA, PR, RO, DO
3. Upload Sales DILO → Should extract AS, PS, SK, MK, AD, CO, TL, AV

### Test 4: Multi-Client Search
1. After appending several DILOs
2. Search Clients section
3. Enter: "Company A, Company B"
4. Should find DILOs containing either term

### Test 5: VA/BVA/NVA Charts
1. Upload Process DILO with VA/BVA/NVA values
2. Click "Compare to Benchmarks"
3. Go to "Value Added Analysis" tab
4. Should show 3-color chart (VA=green, BVA=blue, NVA=red)

---

## 🐛 Troubleshooting

### Issue: "DB is undefined" error

**Cause**: D1 database binding not connected

**Solution**:
1. Verify `wrangler.jsonc` has correct database_id
2. Ensure D1 migration ran successfully in Cloudflare Console
3. Redeploy: `npm run build && npx wrangler pages deploy dist`

### Issue: Data doesn't persist after refresh

**Cause**: D1 database not properly configured or backend API failing

**Solution**:
1. Check browser console for API errors
2. Verify D1 table exists: 
   ```bash
   npx wrangler d1 execute webapp-benchmarks --command="SELECT COUNT(*) FROM benchmarks;"
   ```
3. Check backend logs in Cloudflare Dashboard → Pages → dilo-benchmarking-platform → Logs

### Issue: AI Import returns HTML instead of JSON

**Cause**: OpenAI API key not configured or invalid

**Solution**: This is expected! The app now has graceful fallback:
- AI analysis will fail silently
- You can still import DILOs (REGION, COUNTRY, STREAM fields will be empty)
- Manually fill these fields in the import table before appending

To fix permanently:
1. Get OpenAI API key from https://platform.openai.com/api-keys
2. Add as Cloudflare secret:
   ```bash
   npx wrangler pages secret put OPENAI_API_KEY --project-name dilo-benchmarking-platform
   ```
3. Enter your API key when prompted

### Issue: Sales DILOs not working

**Cause**: Excel layout not recognized

**Solution**: The app uses smart label-based extraction. Ensure your Excel file has:
- Text labels like "Active Sales", "Marketing & Merchandising", etc.
- Values in adjacent cells (within 5 columns to the right)

### Issue: Deployment fails with "Project not found"

**Cause**: Pages project doesn't exist yet

**Solution**:
1. Create project first:
   ```bash
   npx wrangler pages project create dilo-benchmarking-platform --production-branch main
   ```
2. Retry deployment

---

## 📊 Database Verification Commands

### Check if table exists:
```bash
npx wrangler d1 execute webapp-benchmarks --command="SELECT name FROM sqlite_master WHERE type='table';"
```

### Check table schema:
```bash
npx wrangler d1 execute webapp-benchmarks --command="PRAGMA table_info(benchmarks);"
```

### Check record count:
```bash
npx wrangler d1 execute webapp-benchmarks --command="SELECT COUNT(*) FROM benchmarks;"
```

### View sample data:
```bash
npx wrangler d1 execute webapp-benchmarks --command="SELECT type, region, country, va, bva, nva FROM benchmarks LIMIT 5;"
```

### Clear all data (if needed):
```bash
npx wrangler d1 execute webapp-benchmarks --command="DELETE FROM benchmarks;"
```

---

## 🎯 Expected Deployment Output

```
⛅️ wrangler 4.54.0
─────────────────────────────────────────────

🌍  Uploading... (43 files)

✨ Success! Uploaded 43 files (2.34 sec)

✨ Compiled Worker successfully
✨ Uploading Worker bundle...
✨ Uploading _routes.json...

✨ Deployment complete! Take a peek over at
   https://dilo-benchmarking-platform.pages.dev
```

---

## 📞 Need Help?

**Check these resources:**
- `PRODUCTION_D1_SETUP.md` - D1 database setup guide
- `DEPLOYMENT_SUMMARY.md` - Complete change summary
- `README.md` - Project documentation
- GitHub: https://github.com/RenoirGroup/DILOBenchmark2026.git

**Common Issues:**
- API token permissions → See Option 2 above
- D1 connection issues → Verify migration ran in Console
- Data not persisting → Check browser console for errors

---

**Last Updated**: 2026-01-12  
**Database ID**: `30092dbf-fb94-4094-b178-9c5096787fea`  
**Project Name**: `dilo-benchmarking-platform`  
**GitHub**: https://github.com/RenoirGroup/DILOBenchmark2026.git
