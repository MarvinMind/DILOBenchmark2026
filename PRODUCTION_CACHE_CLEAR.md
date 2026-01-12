# Production Cache Clear Instructions

## Issue: Changes deployed but still getting old errors

Even though Cloudflare says the deployment is complete, you're still seeing the old error. This is likely due to browser/CDN caching.

---

## ✅ Solution: Force Cache Clear

### Option 1: Hard Refresh in Browser (FASTEST)

**Windows/Linux:**
- Chrome/Edge/Firefox: `Ctrl + Shift + R` or `Ctrl + F5`

**Mac:**
- Chrome/Safari: `Cmd + Shift + R`
- Firefox: `Cmd + Shift + R`

This forces the browser to bypass cache and fetch fresh code from Cloudflare.

---

### Option 2: Clear Browser Cache Manually

1. Open browser DevTools: `F12` or right-click → Inspect
2. Right-click on the **Refresh button** (next to address bar)
3. Select: **"Empty Cache and Hard Reload"**

---

### Option 3: Purge Cloudflare Cache (if above don't work)

1. Go to: https://dash.cloudflare.com/64eafbdb81651010ebdd24644fa3e2fd/pages/view/dilo-benchmarking-platform
2. Click: **Settings** tab
3. Scroll to: **Build cache**
4. Click: **Clear build cache**
5. Go to: **Deployments** tab
6. Click: **Retry deployment** on the latest deployment

---

## 🔍 Verify the Fix is Live

After clearing cache, check in browser console (F12 → Console):

1. Go to: https://dilo-benchmarking-platform.pages.dev
2. Login: admin / admin123
3. Open Console (F12)
4. Look for: `env.DB (webapp-benchmarks)` in startup logs
5. Try: Click "Append to Database"
6. Should see success message instead of error

---

## 🐛 If Still Not Working

Check if D1 binding is configured in Cloudflare Pages:

1. Go to: https://dash.cloudflare.com/64eafbdb81651010ebdd24644fa3e2fd/pages/view/dilo-benchmarking-platform
2. Click: **Settings** → **Functions**
3. Scroll to: **D1 database bindings**
4. Verify: 
   - Variable name: `DB`
   - D1 database: `webapp-benchmarks`
5. If missing or wrong, click **Edit** and fix it
6. Then: **Retry deployment** to apply changes

---

## ✅ Expected Result

After clearing cache:
- **Error message**: ❌ Gone!
- **"Append to Database"**: ✅ Should show "Successfully saved X benchmark(s)"
- **Refresh page**: ✅ Data persists (loaded from D1)

---

**Try hard refresh first** (Ctrl+Shift+R / Cmd+Shift+R) - this usually fixes it immediately!
