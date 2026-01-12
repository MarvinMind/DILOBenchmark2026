# GitHub Actions Automatic Deployment Setup

## 🎯 Goal: Automatic Deployment on Every Push to `main`

Instead of manual deployment, we'll use **GitHub Actions** to automatically deploy to Cloudflare Pages whenever you push to the `main` branch.

**Benefit**: Make a code change → Git commit → Git push → **Automatic deployment in ~2 minutes!** ✨

---

## 📋 One-Time Setup (5 minutes)

### Step 1: Get Your Cloudflare Account ID

1. Go to: **https://dash.cloudflare.com**
2. Click on any domain or go to **Workers & Pages**
3. Look at the URL - your Account ID is in the URL:
   ```
   https://dash.cloudflare.com/{ACCOUNT_ID}/pages/...
   ```
4. **Copy this Account ID** (format: `1234567890abcdef1234567890abcdef`)

### Step 2: Get Your Cloudflare API Token

You already have this token! It's the one used in the sandbox.

**If you need to find it:**
1. Go to: **https://dash.cloudflare.com/profile/api-tokens**
2. Find your existing token OR create a new one with these permissions:
   - **Account Settings**: Read
   - **Cloudflare Pages**: Edit
   - **User Details**: Read (optional, but recommended)

**Copy the token** (format: `abc123...xyz789`)

### Step 3: Add Secrets to GitHub Repository

1. Go to: **https://github.com/RenoirGroup/DILOBenchmark2026**
2. Click: **Settings** (top right, near the repository name)
3. Left sidebar: Click **Secrets and variables** → **Actions**
4. Click: **New repository secret**

**Add these two secrets:**

#### Secret 1: `CLOUDFLARE_ACCOUNT_ID`
- **Name**: `CLOUDFLARE_ACCOUNT_ID`
- **Value**: Your Account ID from Step 1 (e.g., `1234567890abcdef1234567890abcdef`)
- Click **Add secret**

#### Secret 2: `CLOUDFLARE_API_TOKEN`
- **Name**: `CLOUDFLARE_API_TOKEN`
- **Value**: Your API Token from Step 2 (e.g., `abc123...xyz789`)
- Click **Add secret**

---

## 🚀 How It Works

Once secrets are added:

1. **You make changes** to the code in the sandbox
2. **Git commit and push** to `main` branch
3. **GitHub Actions automatically**:
   - Checks out the code
   - Installs dependencies (`npm ci`)
   - Builds the project (`npm run build`)
   - Deploys to Cloudflare Pages
4. **Deployment completes** in ~2 minutes
5. **Production URL updated**: https://dilo-benchmarking-platform.pages.dev

---

## 📊 Monitoring Deployments

### View Deployment Status

1. Go to: **https://github.com/RenoirGroup/DILOBenchmark2026/actions**
2. You'll see all deployment runs
3. Click on any run to see detailed logs

### Cloudflare Dashboard

1. Go to: **https://dash.cloudflare.com**
2. Navigate: **Workers & Pages** → **dilo-benchmarking-platform**
3. View all deployments, logs, and analytics

---

## 🧪 Testing the Setup

### Test 1: Make a Small Change

```bash
cd /home/user/webapp

# Make a small change (e.g., update README)
echo "Test deployment at $(date)" >> README.md

# Commit and push
git add README.md
git commit -m "Test: GitHub Actions deployment"
git push origin main
```

### Test 2: Watch the Deployment

1. Go to: https://github.com/RenoirGroup/DILOBenchmark2026/actions
2. You should see a new workflow run: "Deploy to Cloudflare Pages"
3. Click on it to watch live logs
4. After ~2 minutes, status should be ✅ **Success**

### Test 3: Verify Production

1. Visit: https://dilo-benchmarking-platform.pages.dev
2. Changes should be live!

---

## 🔧 Workflow File Details

The workflow file is at: `.github/workflows/deploy.yml`

**What it does:**

```yaml
# Triggers on every push to main branch
on:
  push:
    branches:
      - main

# Uses official Cloudflare Pages Action
- uses: cloudflare/pages-action@v1
  with:
    apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
    accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
    projectName: dilo-benchmarking-platform
    directory: dist
```

**Key features:**
- ✅ Automatic deployment on push
- ✅ Uses official Cloudflare action
- ✅ Secure secrets management
- ✅ Build artifacts cached for speed
- ✅ Deployment status visible in GitHub

---

## 🐛 Troubleshooting

### Issue: "Secret not found" error

**Solution**: Verify secrets are named exactly:
- `CLOUDFLARE_ACCOUNT_ID` (not Account_ID or account_id)
- `CLOUDFLARE_API_TOKEN` (not API_TOKEN or api_token)

### Issue: "Authentication failed" error

**Solution**: 
1. Check API token has correct permissions:
   - Account Settings: Read
   - Cloudflare Pages: Edit
2. Generate a new token if needed
3. Update the `CLOUDFLARE_API_TOKEN` secret in GitHub

### Issue: "Project not found" error

**Solution**: The Cloudflare Pages project needs to exist first.

**Option A: Create via Dashboard** (RECOMMENDED)
1. Go to: https://dash.cloudflare.com
2. Navigate: **Workers & Pages** → **Create application** → **Pages**
3. Connect your GitHub repository: `RenoirGroup/DILOBenchmark2026`
4. Project name: `dilo-benchmarking-platform`
5. Build settings:
   - Build command: `npm run build`
   - Build output directory: `dist`
6. Click **Save and Deploy**
7. After first deployment, GitHub Actions will take over for all future deployments

**Option B: Let GitHub Actions Create It**
- First deployment may fail, but will create the project
- Second deployment will succeed

### Issue: D1 Database not connected

**Solution**: Add D1 binding in Cloudflare Dashboard:
1. Go to: **Workers & Pages** → **dilo-benchmarking-platform** → **Settings** → **Functions**
2. Scroll to: **D1 database bindings**
3. Add binding:
   - Variable name: `DB`
   - D1 database: `webapp-benchmarks`
4. Click **Save**
5. Trigger a new deployment (push to main)

---

## ✅ Expected Results

### GitHub Actions Tab
- ✅ Green checkmark for each deployment
- ⏱️ ~2 minute deployment time
- 📊 Detailed logs available

### Cloudflare Dashboard
- ✅ New deployment created automatically
- 🌍 Production URL: https://dilo-benchmarking-platform.pages.dev
- 📈 Traffic and analytics visible

### Your Workflow
1. Edit code in sandbox
2. `git commit && git push`
3. ☕ Wait 2 minutes
4. ✅ Live on production!

---

## 🎯 Current Status

| Component | Status |
|-----------|--------|
| **GitHub Actions Workflow** | ✅ Created (`.github/workflows/deploy.yml`) |
| **Secrets Setup** | ⏳ **YOU NEED TO ADD** (CLOUDFLARE_ACCOUNT_ID, CLOUDFLARE_API_TOKEN) |
| **First Deployment** | ⏳ Will happen after secrets are added and code is pushed |

---

## 🚀 Next Steps

1. ✅ **Add GitHub Secrets** (see Step 3 above)
2. ✅ **Push workflow file to GitHub**:
   ```bash
   cd /home/user/webapp
   git add .github/workflows/deploy.yml
   git add GITHUB_ACTIONS_SETUP.md
   git commit -m "Add GitHub Actions for automatic deployment"
   git push origin main
   ```
3. ✅ **Watch deployment in GitHub Actions tab**
4. ✅ **Verify at**: https://dilo-benchmarking-platform.pages.dev

---

## 📞 Need Help?

**Finding Account ID:**
- URL format: `https://dash.cloudflare.com/{ACCOUNT_ID}/pages/...`
- Or: Dashboard → Account Home → Copy from URL

**Finding API Token:**
- https://dash.cloudflare.com/profile/api-tokens

**GitHub Secrets:**
- https://github.com/RenoirGroup/DILOBenchmark2026/settings/secrets/actions

---

**Last Updated**: 2026-01-12  
**Workflow File**: `.github/workflows/deploy.yml`  
**Project Name**: `dilo-benchmarking-platform`  
**Production URL**: https://dilo-benchmarking-platform.pages.dev
