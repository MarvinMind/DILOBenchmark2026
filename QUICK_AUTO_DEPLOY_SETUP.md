# 🚀 Quick Auto-Deploy Setup (5 Minutes)

## The Problem
Manual deployment is too slow and cumbersome.

## The Solution
**GitHub Actions** - Automatic deployment on every push to `main` branch!

---

## ⚡ Quick Setup (3 Steps)

### Step 1: Add GitHub Secrets (2 minutes)

1. Go to: https://github.com/RenoirGroup/DILOBenchmark2026/settings/secrets/actions
2. Click: **New repository secret**

**Add these 2 secrets:**

#### Secret 1: CLOUDFLARE_ACCOUNT_ID
- Name: `CLOUDFLARE_ACCOUNT_ID`
- Value: Find it in your Cloudflare Dashboard URL:
  - Go to: https://dash.cloudflare.com
  - URL format: `https://dash.cloudflare.com/{ACCOUNT_ID}/...`
  - Copy the long hex string (e.g., `1234567890abcdef...`)

#### Secret 2: CLOUDFLARE_API_TOKEN
- Name: `CLOUDFLARE_API_TOKEN`
- Value: Your Cloudflare API token (the one you've been using)
  - If you don't have it: https://dash.cloudflare.com/profile/api-tokens
  - Create new token with permissions:
    - Account Settings: Read
    - Cloudflare Pages: Edit

### Step 2: Add Workflow File via GitHub Web Interface (2 minutes)

Since the GitHub App can't create workflow files, you need to add it manually:

1. Go to: https://github.com/RenoirGroup/DILOBenchmark2026
2. Click: **Add file** → **Create new file**
3. File path: `.github/workflows/deploy.yml`
4. Copy and paste this content:

```yaml
name: Deploy to Cloudflare Pages

on:
  push:
    branches:
      - main

jobs:
  deploy:
    runs-on: ubuntu-latest
    permissions:
      contents: read
      deployments: write
    name: Deploy to Cloudflare Pages
    steps:
      - name: Checkout
        uses: actions/checkout@v4

      - name: Setup Node.js
        uses: actions/setup-node@v4
        with:
          node-version: '18'
          cache: 'npm'

      - name: Install dependencies
        run: npm ci

      - name: Build
        run: npm run build

      - name: Deploy to Cloudflare Pages
        uses: cloudflare/pages-action@v1
        with:
          apiToken: ${{ secrets.CLOUDFLARE_API_TOKEN }}
          accountId: ${{ secrets.CLOUDFLARE_ACCOUNT_ID }}
          projectName: dilo-benchmarking-platform
          directory: dist
          gitHubToken: ${{ secrets.GITHUB_TOKEN }}
          branch: main
```

5. Click: **Commit changes** → **Commit directly to the main branch**

### Step 3: Watch It Deploy! (1 minute)

1. Go to: https://github.com/RenoirGroup/DILOBenchmark2026/actions
2. You'll see: **Deploy to Cloudflare Pages** workflow running
3. Click on it to watch live logs
4. After ~2 minutes: ✅ **Success!**
5. Visit: https://dilo-benchmarking-platform.pages.dev

---

## ✨ From Now On: Automatic Deployment!

**Your new workflow:**

```bash
# 1. Make changes in sandbox
cd /home/user/webapp

# 2. Edit files, test locally
# ...

# 3. Commit and push
git add .
git commit -m "Your change description"
git push origin main

# 4. Done! GitHub Actions deploys automatically in ~2 minutes
# No more manual deployment! ✨
```

---

## 🎯 What You Get

✅ **Automatic deployment** on every push  
✅ **2-minute deployments** (build + deploy)  
✅ **Visible in GitHub** (Actions tab shows status)  
✅ **No manual commands** needed  
✅ **Production URL** always up-to-date  
✅ **D1 Database** automatically connected  
✅ **Rollback capability** (redeploy any previous commit)

---

## 🔍 Quick Reference

| What | Where |
|------|-------|
| **Add Secrets** | https://github.com/RenoirGroup/DILOBenchmark2026/settings/secrets/actions |
| **Add Workflow** | Create `.github/workflows/deploy.yml` via GitHub web UI |
| **Watch Deployments** | https://github.com/RenoirGroup/DILOBenchmark2026/actions |
| **Production URL** | https://dilo-benchmarking-platform.pages.dev |
| **Cloudflare Dashboard** | https://dash.cloudflare.com |

---

## 🐛 Troubleshooting

### First deployment fails with "Project not found"?

**Solution**: Create the Cloudflare Pages project first:
1. Go to: https://dash.cloudflare.com
2. **Workers & Pages** → **Create application** → **Pages**
3. Connect GitHub: `RenoirGroup/DILOBenchmark2026`
4. Project name: `dilo-benchmarking-platform`
5. Build command: `npm run build`
6. Output directory: `dist`
7. **Environment variables** → Add:
   - Click: **Add variable**
   - Name: `NODE_VERSION`
   - Value: `18`
8. Click **Save and Deploy**

After first deployment from dashboard, GitHub Actions will take over all future deployments.

### D1 Database not connected?

**Solution**: Add D1 binding in Cloudflare:
1. Dashboard → **dilo-benchmarking-platform** → **Settings** → **Functions**
2. **D1 database bindings** → **Add binding**
3. Variable name: `DB`
4. D1 database: `webapp-benchmarks`
5. **Save**

### Deployment succeeds but site doesn't work?

**Check:**
1. Browser console for errors (F12)
2. Cloudflare Dashboard → Logs
3. Verify D1 binding is set (see above)

---

## 📊 Expected Workflow File Location

After you create it via GitHub web interface:

```
DILOBenchmark2026/
├── .github/
│   └── workflows/
│       └── deploy.yml  ← You create this via GitHub web UI
├── src/
├── public/
└── ...
```

---

## ✅ Verification Checklist

After setup:

- [ ] Added `CLOUDFLARE_ACCOUNT_ID` secret to GitHub
- [ ] Added `CLOUDFLARE_API_TOKEN` secret to GitHub
- [ ] Created `.github/workflows/deploy.yml` via GitHub web UI
- [ ] Watched first deployment in Actions tab
- [ ] Verified production site works: https://dilo-benchmarking-platform.pages.dev
- [ ] Tested: Make a change → Commit → Push → Auto-deploys ✨

---

**Last Updated**: 2026-01-12  
**Status**: Ready for setup  
**Time Required**: 5 minutes  
**Result**: Automatic deployment forever! 🚀
