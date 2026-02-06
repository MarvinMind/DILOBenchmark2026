# UptimeRobot Quick Setup Guide

## ⚡ 5-Minute Setup

### **Step 1: Create UptimeRobot Account**
1. Go to: https://uptimerobot.com/
2. Sign up (free - includes 50 monitors)
3. Verify your email

---

### **Step 2: Add Primary Monitor**

Click **"+ Add New Monitor"**

**Monitor Settings:**
```
Monitor Type: HTTP(s)
Friendly Name: DILO Platform - Health Check
URL: https://dilo-benchmarking-platform.pages.dev/health
Monitoring Interval: 5 minutes
```

**Advanced Options:**
```
Keyword Monitoring: Enable
Keyword: "status":"healthy"
Alert When: Keyword Not Found
```

Click **"Create Monitor"**

---

### **Step 3: Add Backup Monitor**

Click **"+ Add New Monitor"** again

**Monitor Settings:**
```
Monitor Type: HTTP(s)
Friendly Name: DILO Platform - Ping
URL: https://dilo-benchmarking-platform.pages.dev/ping
Monitoring Interval: 5 minutes
```

**Advanced Options:**
```
Keyword Monitoring: Enable
Keyword: "status":"ok"
Alert When: Keyword Not Found
```

Click **"Create Monitor"**

---

### **Step 4: Configure Alerts**

1. Go to **"My Settings"**
2. Click **"Add Alert Contact"**
3. Select **"E-mail"**
4. Enter your email address
5. Verify email (check inbox)

**Recommended Alert Settings:**
- ✅ Alert me when: Down
- ✅ Alert me when: Up (after being down)
- ✅ Re-alert if still down: Every 30 minutes

---

### **Step 5: Test Your Setup**

**Check Current Status:**
1. Go to your UptimeRobot dashboard
2. You should see both monitors showing "Up" with green status
3. Check response times (should be < 1 second)

**Test Health Check Manually:**
```bash
curl https://dilo-benchmarking-platform.pages.dev/health
```

Expected output:
```json
{
  "status": "healthy",
  "checks": {
    "database": {"status": "pass"},
    "users": {"status": "pass"},
    "sessions": {"status": "pass"},
    "openai": {"status": "pass"},
    "system": {"status": "pass"}
  }
}
```

---

## 🎯 What You're Monitoring

| Monitor | Purpose | Alert Triggers |
|---------|---------|----------------|
| Health Check | Monitors D1 database, KV sessions, users table, OpenAI API | Status != 200, keyword "healthy" not found |
| Ping | Basic uptime check | Status != 200, keyword "ok" not found |

---

## 📧 You'll Get Alerts For:

- ❌ **Site Down**: If the platform is unreachable
- ❌ **Database Issues**: If D1 database connection fails
- ❌ **Session Issues**: If KV namespace has problems
- ⚠️ **Degraded Service**: If optional features fail (OpenAI API)
- ✅ **Recovery**: When issues are resolved

---

## 📊 Dashboard Access

**Your UptimeRobot Dashboard**: https://uptimerobot.com/dashboard

**What to Check Daily:**
- Uptime percentage (should be 99.9%+)
- Response time (should be < 1 second)
- Recent incidents (should be none!)

---

## 🔧 Troubleshooting

### **Monitor Shows "Down"**

1. Check the health endpoint manually:
   ```bash
   curl https://dilo-benchmarking-platform.pages.dev/health
   ```

2. Check Cloudflare Pages deployment status:
   - https://dash.cloudflare.com/64eafbdb81651010ebdd24644fa3e2fd/pages/view/dilo-benchmarking-platform

3. Check for Cloudflare incidents:
   - https://www.cloudflarestatus.com/

---

### **Keyword Not Found Alert**

This means the endpoint returned 200 but the response doesn't contain the expected keyword.

**For Health Check:**
- Keyword: `"status":"healthy"`
- If missing, check the full response - it might say `"status":"degraded"` or `"status":"unhealthy"`

**For Ping:**
- Keyword: `"status":"ok"`
- If missing, the endpoint might be returning an error

---

## 🚀 Optional Advanced Setup

### **Add Slack Notifications**

1. Create Slack incoming webhook
2. In UptimeRobot: My Settings → Alert Contacts
3. Select "Webhook"
4. Paste Slack webhook URL
5. Now you'll get alerts in Slack!

### **Add Discord Notifications**

1. Discord Server Settings → Integrations → Webhooks
2. Create new webhook
3. Copy webhook URL
4. Add to UptimeRobot as Alert Contact

### **Add More Monitors**

**Login Page Monitor:**
```
URL: https://dilo-benchmarking-platform.pages.dev/login
Keyword: "DILO Benchmarking Platform"
```

**API Monitor:**
```
URL: https://dilo-benchmarking-platform.pages.dev/api/benchmarks
Accept: 200 or 401 (both mean API is running)
```

---

## ✅ Setup Complete!

You now have:
- ✅ 24/7 monitoring of your platform
- ✅ Email alerts for downtime
- ✅ Health check monitoring all critical systems
- ✅ Backup ping monitor for redundancy

**Next Steps:**
- Check your dashboard daily
- Respond to alerts promptly
- Review uptime reports monthly

**Need Help?**
- Health Check Documentation: `/HEALTH_CHECK_SETUP.md`
- UptimeRobot Help: https://blog.uptimerobot.com/
