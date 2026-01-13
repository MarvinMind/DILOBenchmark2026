# 🚨 URGENT: Fix Session Expiry with Cloudflare KV

## 🔥 Critical Issue
**Sessions expire immediately** because:

1. Login creates session in Worker A's memory
2. Next API call goes to Worker B (load balancing)
3. Worker B doesn't have the session → "Session expired"

**In-memory sessions DO NOT WORK with Cloudflare Workers!**

---

## ✅ Solution: Use Cloudflare KV

### Step 1: Create KV Namespace

**Via Dashboard** (RECOMMENDED):
1. Go to: https://dash.cloudflare.com/64eafbdb81651010ebdd24644fa3e2fd/workers-and-pages/kv
2. Click: **Create namespace**
3. Name: `dilo-sessions`
4. Click: **Add**
5. **Copy the ID** (looks like: `abc123def456...`)

**Via Command Line** (alternative):
```bash
npx wrangler kv namespace create SESSIONS --preview
# Copy the namespace ID from output
```

---

### Step 2: Add KV Binding to Cloudflare Pages

1. Go to: https://dash.cloudflare.com/64eafbdb81651010ebdd24644fa3e2fd/pages/view/dilo-benchmarking-platform
2. Click: **Settings** > **Functions**
3. Scroll to: **KV namespace bindings**
4. Click: **Add binding**
5. Set:
   - **Variable name**: `SESSIONS` (uppercase)
   - **KV namespace**: Select `dilo-sessions`
6. Click: **Save**
7. **Trigger a redeploy**: Push any change to GitHub

---

### Step 3: Update auth.ts to Use KV

Replace the in-memory Map with KV storage:

**File: `src/auth.ts`**

```typescript
// OLD (BROKEN):
const sessions = new Map<string, { username: string; created: number }>();

export function createSession(username: string): string {
  const token = generateSessionToken(username);
  sessions.set(token, { username, created: Date.now() });
  return token;
}

export function getSession(token: string): { username: string; created: number } | null {
  return sessions.get(token) || null;
}
```

**NEW (WORKING):**

```typescript
export interface User {
  username: string;
  password: string;
  role: string;
  fullName: string;
}

const users: User[] = [
  { username: 'admin', password: 'admin123', role: 'Administrator', fullName: 'Admin User' },
  { username: 'boss', password: 'boss123', role: 'Senior Consultant', fullName: 'Keith Symondson' },
  { username: 'consultant', password: 'consult123', role: 'Consultant', fullName: 'Jane Smith' },
];

// Session management now uses KV (passed as parameter)
export function validateUser(username: string, password: string): User | null {
  const user = users.find(u => u.username === username && u.password === password);
  return user || null;
}

export function generateSessionToken(username: string): string {
  return `${username}-${Date.now()}-${Math.random().toString(36).substring(2)}`;
}

// Create session in KV
export async function createSession(username: string, kv: KVNamespace): Promise<string> {
  const token = generateSessionToken(username);
  const sessionData = JSON.stringify({ username, created: Date.now() });
  
  // Store in KV with 24 hour expiration
  await kv.put(token, sessionData, {
    expirationTtl: 24 * 60 * 60 // 24 hours
  });
  
  return token;
}

// Get session from KV
export async function getSession(token: string, kv: KVNamespace): Promise<{ username: string; created: number } | null> {
  const sessionData = await kv.get(token);
  
  if (!sessionData) {
    return null;
  }
  
  try {
    return JSON.parse(sessionData);
  } catch {
    return null;
  }
}

// Destroy session in KV
export async function destroySession(token: string, kv: KVNamespace): Promise<void> {
  await kv.delete(token);
}

export function getUserByUsername(username: string): User | null {
  return users.find(u => u.username === username) || null;
}
```

---

### Step 4: Update index.tsx to Pass KV

**File: `src/index.tsx`**

Update the login endpoint:

```typescript
// OLD:
app.post('/api/login', async (c) => {
  const sessionToken = createSession(username);  // ❌ No KV passed
  setCookie(c, 'session', sessionToken, {...});
});

// NEW:
app.post('/api/login', async (c) => {
  const { env } = c;
  const SESSIONS = env.SESSIONS;  // Get KV from environment
  
  if (!SESSIONS) {
    return c.json({ success: false, message: 'Session storage not configured' }, 500);
  }
  
  const sessionToken = await createSession(username, SESSIONS);  // ✅ Pass KV
  setCookie(c, 'session', sessionToken, {...});
});
```

Update the requireAuth middleware:

```typescript
// OLD:
async function requireAuth(c: any, next: any) {
  const sessionToken = getCookie(c, 'session');
  const session = getSession(sessionToken);  // ❌ No KV passed
  ...
}

// NEW:
async function requireAuth(c: any, next: any) {
  const { env } = c;
  const SESSIONS = env.SESSIONS;
  
  if (!SESSIONS) {
    return c.json({ success: false, message: 'Session storage not configured' }, 500);
  }
  
  const sessionToken = getCookie(c, 'session');
  if (!sessionToken) {
    if (isApiRequest) {
      return c.json({ success: false, message: 'Authentication required' }, 401);
    }
    return c.redirect('/login');
  }
  
  const session = await getSession(sessionToken, SESSIONS);  // ✅ Pass KV
  if (!session) {
    deleteCookie(c, 'session');
    if (isApiRequest) {
      return c.json({ success: false, message: 'Session expired' }, 401);
    }
    return c.redirect('/login');
  }
  
  const user = getUserByUsername(session.username);
  if (!user) {
    if (isApiRequest) {
      return c.json({ success: false, message: 'User not found' }, 401);
    }
    return c.redirect('/login');
  }
  
  c.set('user', user);
  await next();
}
```

Update the logout endpoint:

```typescript
// OLD:
app.post('/api/logout', (c) => {
  const sessionToken = getCookie(c, 'session');
  if (sessionToken) {
    destroySession(sessionToken);  // ❌ No KV passed
  }
  ...
});

// NEW:
app.post('/api/logout', async (c) => {
  const { env } = c;
  const SESSIONS = env.SESSIONS;
  
  if (!SESSIONS) {
    return c.json({ success: false, message: 'Session storage not configured' }, 500);
  }
  
  const sessionToken = getCookie(c, 'session');
  if (sessionToken) {
    await destroySession(sessionToken, SESSIONS);  // ✅ Pass KV
    deleteCookie(c, 'session');
  }
  return c.json({ success: true });
});
```

---

### Step 5: Add Type Definitions

**File: `src/index.tsx`** (at the top):

```typescript
import { Hono } from 'hono';

// Add KV to environment bindings
type Bindings = {
  DB: D1Database;
  SESSIONS: KVNamespace;  // ← Add this
  OPENAI_API_KEY: string;
}

const app = new Hono<{ Bindings: Bindings }>();
```

---

## 🧪 Testing After Implementation

1. **Deploy changes** (push to GitHub)
2. **Wait for deployment** (~2 minutes)
3. **Clear browser cookies** completely
4. **Log in**: admin / admin123
5. **Try "Append to Database"** → Should work!
6. **Refresh the page** → Should stay logged in! ✅
7. **Close and reopen browser** → Should stay logged in! ✅

---

## 📊 Why This Fixes the Issue

### Before (Broken)
```
User Login → Worker A creates session in memory
Next API Call → Worker B (no session in memory) → 401 ❌
```

### After (Fixed)
```
User Login → Worker A creates session in KV
Next API Call → Worker B reads session from KV → Success ✅
```

**KV is shared across ALL worker instances!**

---

## ⏰ Priority: CRITICAL

This must be implemented before the app can work properly in production!

**Estimated time**: 15 minutes
- 5 min: Create KV namespace and add binding
- 10 min: Code changes (or I can do them)

---

## 📞 Need Help?

If you need me to implement the code changes, just:
1. Create the KV namespace in dashboard
2. Add the binding to Pages settings
3. Let me know the namespace ID
4. I'll update the code and push
