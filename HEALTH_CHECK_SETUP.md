# Health Check & Monitoring Setup

## 🏥 Health Check Endpoints

### **1. Comprehensive Health Check: `/health`**

**URL**: `https://dilo-benchmarking-platform.pages.dev/health`

**Purpose**: Monitors all critical systems and returns detailed status

**Response Format**:
```json
{
  "timestamp": "2026-01-21T06:00:00.000Z",
  "status": "healthy",
  "response_time_ms": 145,
  "checks": {
    "database": {
      "status": "pass",
      "message": "D1 Database connected",
      "benchmark_records": 2172
    },
    "users": {
      "status": "pass",
      "message": "Users table accessible",
      "active_users": 3
    },
    "sessions": {
      "status": "pass",
      "message": "KV Sessions working"
    },
    "openai": {
      "status": "warn",
      "message": "OpenAI API key not set (AI analysis will fail)"
    },
    "system": {
      "status": "pass",
      "message": "Application running",
      "environment": "cloudflare-pages",
      "region": "SJC"
    }
  }
}
```

**Status Codes**:
- `200 OK`: System is `healthy` or `degraded` (minor issues)
- `503 Service Unavailable`: System is `unhealthy` (critical failure)

**Status Levels**:
- ✅ **healthy**: All systems operational
- ⚠️ **degraded**: Minor issues (e.g., OpenAI key missing, but core features work)
- ❌ **unhealthy**: Critical failure (database down, KV unavailable, etc.)

---

### **2. Simple Ping: `/ping`**

**URL**: `https://dilo-benchmarking-platform.pages.dev/ping`

**Purpose**: Basic uptime check (no database queries)

**Response**:
```json
{
  "status": "ok",
  "timestamp": "2026-01-21T06:00:00.000Z"
}
```

---

## 📊 What the Health Check Monitors

### **1. D1 Database (Critical)**
- ✅ Database connection
- ✅ Benchmarks table accessible
- ✅ Record count
- ❌ Fails if: Database not configured or unreachable

### **2. Users Table (Critical)**
- ✅ Users table exists
- ✅ Active user count
- ⚠️ Warns if: No active users found
- ❌ Fails if: Table missing or query fails

### **3. KV Sessions (Critical)**
- ✅ KV namespace configured
- ✅ Write/read/delete operations
- ❌ Fails if: KV not configured or read/write fails

### **4. OpenAI API (Optional)**
- ✅ API key configured
- ⚠️ Warns if: Key not set (AI analysis won't work)
- ℹ️ Non-critical: App works without it

### **5. System Info**
- ✅ Application running
- ✅ Cloudflare region
- ✅ Response time

---

## 🤖 UptimeRobot Setup

### **Step 1: Create Account**
1. Go to: https://uptimerobot.com/
2. Sign up for free account (50 monitors included)

### **Step 2: Add Monitor**

**Basic Settings**:
- **Monitor Type**: HTTP(s)
- **Friendly Name**: `DILO Benchmarking Platform - Health`
- **URL**: `https://dilo-benchmarking-platform.pages.dev/health`
- **Monitoring Interval**: 5 minutes (free tier) or 1 minute (paid)

**Advanced Settings**:
- **HTTP Method**: GET
- **Expected Status Code**: 200
- **Alert When**: 
  - ✅ Down (status code != 200)
  - ✅ Keyword Not Found (optional)

**Optional - Keyword Monitoring**:
- **Keyword**: `"status":"healthy"`
- **Alert if keyword**: Not Found

This will alert you if the endpoint returns 200 but status is "unhealthy" or "degraded"

### **Step 3: Set Up Alert Contacts**

1. Go to **My Settings** → **Alert Contacts**
2. Add your email: `your-email@example.com`
3. Add SMS (optional, paid feature)
4. Add webhook to Slack/Discord (optional):
   - Slack: Create incoming webhook
   - Discord: Create webhook URL
   - Paste webhook URL in UptimeRobot

### **Step 4: Configure Alert Settings**

**Recommended Settings**:
- **Alert Frequency**: Alert me each time
- **Send alerts when**: Down
- **Re-alert if still down**: Every 30 minutes
- **Alert on**: Status changes (up/down)

### **Step 5: Add Multiple Monitors (Recommended)**

**Monitor 1: Comprehensive Health Check**
- URL: `https://dilo-benchmarking-platform.pages.dev/health`
- Interval: 5 minutes
- Check keyword: `"status":"healthy"`

**Monitor 2: Simple Ping (Backup)**
- URL: `https://dilo-benchmarking-platform.pages.dev/ping`
- Interval: 5 minutes
- Check keyword: `"status":"ok"`

**Monitor 3: Login Page**
- URL: `https://dilo-benchmarking-platform.pages.dev/login`
- Interval: 5 minutes
- Check keyword: `DILO Benchmarking Platform`

**Monitor 4: API Endpoint (Protected)**
- URL: `https://dilo-benchmarking-platform.pages.dev/api/benchmarks`
- Interval: 5 minutes
- Expected status: 200 or 401 (both indicate API is running)

---

## 📧 Alert Configuration Examples

### **Email Alert Example**:
```
Subject: [UptimeRobot] DILO Benchmarking Platform - Health is DOWN

Monitor: DILO Benchmarking Platform - Health
Status: DOWN
URL: https://dilo-benchmarking-platform.pages.dev/health
Reason: HTTP 503 (Service Unavailable)
Time: 2026-01-21 06:00:00 UTC
```

### **Slack Alert Setup**:
1. Go to your Slack workspace
2. Add "Incoming Webhooks" app
3. Choose channel (e.g., `#alerts`)
4. Copy Webhook URL
5. Add to UptimeRobot as Alert Contact

### **Discord Alert Setup**:
1. Go to Server Settings → Integrations → Webhooks
2. Click "New Webhook"
3. Name it "UptimeRobot"
4. Choose channel (e.g., `#monitoring`)
5. Copy Webhook URL
6. Add to UptimeRobot as Alert Contact

---

## 🔍 Troubleshooting Health Check Issues

### **Status: "unhealthy" - Database Error**

**Symptom**: `"database": {"status": "fail"}`

**Possible Causes**:
- D1 database deleted or renamed
- Database binding misconfigured in wrangler.jsonc
- Database table corruption

**Fix**:
1. Check Cloudflare D1 dashboard
2. Verify `webapp-benchmarks` exists
3. Run: `SELECT COUNT(*) FROM benchmarks;`
4. Check wrangler.jsonc bindings

---

### **Status: "unhealthy" - KV Sessions Error**

**Symptom**: `"sessions": {"status": "fail"}`

**Possible Causes**:
- KV namespace deleted or renamed
- KV binding misconfigured
- KV quota exceeded (unlikely on free tier)

**Fix**:
1. Check Cloudflare KV dashboard
2. Verify KV namespace exists: `0886dc0481b547e1831e2e187ee941d6`
3. Check wrangler.jsonc bindings

---

### **Status: "degraded" - No Active Users**

**Symptom**: `"users": {"status": "warn", "message": "No active users found"}`

**Possible Causes**:
- All users blocked (`is_active = 0`)
- Users table empty

**Fix**:
1. Go to Cloudflare D1 Console
2. Run: `SELECT * FROM users WHERE is_active = 1;`
3. If empty, run: `UPDATE users SET is_active = 1 WHERE username = 'admin';`
4. Or re-insert users with migration SQL

---

### **Status: "degraded" - OpenAI Key Missing**

**Symptom**: `"openai": {"status": "warn"}`

**Impact**: AI analysis won't work, but core features are fine

**Fix** (optional):
1. Get OpenAI API key from https://platform.openai.com/api-keys
2. Run: `npx wrangler pages secret put OPENAI_API_KEY --project-name dilo-benchmarking-platform`
3. Paste your API key

---

## 📊 Monitoring Dashboard

### **UptimeRobot Dashboard URL**:
`https://uptimerobot.com/dashboard`

**What You'll See**:
- ✅ Uptime percentage (target: 99.9%+)
- 📊 Response time graph
- 📅 Incident history
- 🔔 Active alerts

### **Recommended Metrics to Track**:
- **Uptime**: Should be 99.9%+ (≤ 43 minutes downtime/month)
- **Response Time**: Should be < 500ms average
- **Incidents**: Track frequency and root causes

---

## 🚀 Testing the Health Check

### **Manual Test**:
```bash
# Test health endpoint
curl https://dilo-benchmarking-platform.pages.dev/health

# Test ping endpoint
curl https://dilo-benchmarking-platform.pages.dev/ping

# Check response time
curl -w "\nTime: %{time_total}s\n" https://dilo-benchmarking-platform.pages.dev/health
```

### **Expected Results**:
- **Status Code**: 200
- **Response Time**: < 500ms
- **Status**: "healthy" or "degraded"
- **All Checks**: "pass" or "warn" (no "fail")

---

## 📈 Recommended Monitoring Schedule

**Daily Checks**:
- Check UptimeRobot dashboard
- Review any incidents from last 24 hours

**Weekly Checks**:
- Review uptime percentage
- Check average response time trends
- Test manual login with `admin` account

**Monthly Checks**:
- Review incident patterns
- Update alert contacts if needed
- Test all monitoring endpoints manually

---

## 🎯 Success Criteria

Your monitoring is working correctly when:
- ✅ Health check returns `200 OK` with `"status": "healthy"`
- ✅ All checks show `"status": "pass"` (except OpenAI which can be "warn")
- ✅ Response time < 500ms
- ✅ UptimeRobot shows 99.9%+ uptime
- ✅ You receive alerts immediately when issues occur

---

## 📝 Next Steps

1. ✅ Deploy health check endpoint (done)
2. ⏭️ Create UptimeRobot account
3. ⏭️ Add 4 monitors (health, ping, login, API)
4. ⏭️ Configure email alerts
5. ⏭️ Test by stopping the service (optional)
6. ⏭️ Set up Slack/Discord webhooks (optional)
7. ⏭️ Document incidents and resolutions

---

## 🔗 Quick Links

- **Health Check**: https://dilo-benchmarking-platform.pages.dev/health
- **Ping**: https://dilo-benchmarking-platform.pages.dev/ping
- **UptimeRobot**: https://uptimerobot.com/
- **Cloudflare Dashboard**: https://dash.cloudflare.com/
- **GitHub Repo**: https://github.com/RenoirGroup/DILOBenchmark2026
