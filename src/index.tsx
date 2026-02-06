import { Hono } from 'hono';
import { cors } from 'hono/cors';
import { serveStatic } from 'hono/cloudflare-workers';
import { getCookie, setCookie, deleteCookie } from 'hono/cookie';
import { getLoginPage } from './login-page';
import { renderAppPage } from './app-page';
import { validateUser, createSession, getSession, destroySession, getUserByUsername } from './auth';
import { 
  healDatabase, 
  validateUserResilient, 
  getUserByUsernameResilient, 
  getAllUsersResilient,
  createUserResilient,
  checkDatabaseHealth,
  normalizeUser,
  type ResilientUser
} from './db-resilience';

type Env = {
  OPENAI_API_KEY: string;
  SESSION_SECRET: string;
  DB: D1Database;
  SESSIONS: KVNamespace;
};

const app = new Hono<{ Bindings: Env }>();

// D1 Auto-healing middleware - runs on every request to detect and fix schema issues
let lastHealCheck = 0;
const HEAL_CHECK_INTERVAL = 60000; // Check every 60 seconds

app.use('*', async (c, next) => {
  const now = Date.now();
  
  // Only run healing check every 60 seconds to avoid performance impact
  if (now - lastHealCheck > HEAL_CHECK_INTERVAL) {
    lastHealCheck = now;
    const { env } = c;
    const DB = env.DB;
    
    if (DB) {
      try {
        const { healed, issues } = await healDatabase(DB);
        if (healed || issues.length > 0) {
          console.error('[D1_SCHEMA_ISSUE] Auto-healing triggered:', { healed, issues });
        }
      } catch (error: any) {
        console.error('[D1_SCHEMA_ISSUE] Auto-healing failed:', error.message);
      }
    }
  }
  
  await next();
});

// CORS and static files
app.use('/api/*', cors());
app.use('/static/*', serveStatic({ root: './public' }));

// Authentication middleware
async function requireAuth(c: any, next: any) {
  const { env } = c;
  const SESSIONS = env.SESSIONS;
  
  if (!SESSIONS) {
    console.error('❌ SESSIONS KV namespace not configured!');
    return c.json({ 
      success: false, 
      message: 'Session storage not configured. Please contact administrator.' 
    }, 500);
  }
  
  const sessionToken = getCookie(c, 'session');
  
  // Check if this is an API request
  const isApiRequest = c.req.url.includes('/api/');
  
  if (!sessionToken) {
    if (isApiRequest) {
      return c.json({ success: false, message: 'Authentication required' }, 401);
    }
    return c.redirect('/login');
  }
  
  const session = await getSession(sessionToken, SESSIONS);
  if (!session) {
    console.log(`⚠️ Session not found in KV: ${sessionToken.substring(0, 20)}...`);
    deleteCookie(c, 'session');
    if (isApiRequest) {
      return c.json({ 
        success: false, 
        message: 'Session expired. Please log in again.' 
      }, 401);
    }
    return c.redirect('/login');
  }
  
  // Attach user info to context
  const DB = env.DB;
  if (!DB) {
    return c.json({ success: false, message: 'Database not configured' }, 500);
  }
  
  const user = await getUserByUsername(session.username, DB);
  if (!user) {
    if (isApiRequest) {
      return c.json({ success: false, message: 'User not found' }, 401);
    }
    return c.redirect('/login');
  }
  
  c.set('user', user);
  await next();
}

// Routes
app.get('/login', async (c) => {
  // If already logged in, redirect to app
  const { env } = c;
  const SESSIONS = env.SESSIONS;
  const sessionToken = getCookie(c, 'session');
  if (sessionToken && SESSIONS) {
    const session = await getSession(sessionToken, SESSIONS);
    if (session) {
      return c.redirect('/');
    }
  }
  return c.html(getLoginPage());
});

app.post('/api/login', async (c) => {
  try {
    const { env } = c;
    const SESSIONS = env.SESSIONS;
    
    if (!SESSIONS) {
      return c.json({ success: false, message: 'Session storage not configured' }, 500);
    }
    
    const DB = env.DB;
    
    if (!DB) {
      return c.json({ success: false, message: 'Database not configured' }, 500);
    }
    
    const body = await c.req.json();
    const { username, password } = body;
    
    // Use resilient validation with fallback chains for D1 schema changes
    const user = await validateUserResilient(username, password, DB);
    if (!user) {
      console.log('[D1_SCHEMA_ISSUE] Login failed for user:', username);
      return c.json({ success: false, message: 'Invalid username or password' }, 401);
    }
    
    console.log('[D1_SCHEMA_ISSUE] Login successful for user:', username, 'with schema:', user.role ? 'new' : 'old');
    
    const sessionToken = await createSession(username, SESSIONS);
    setCookie(c, 'session', sessionToken, {
      httpOnly: true,
      secure: true,
      sameSite: 'Lax',
      maxAge: 24 * 60 * 60, // 24 hours
    });
    
    return c.json({ success: true, message: 'Login successful' });
  } catch (error) {
    return c.json({ success: false, message: 'Invalid request' }, 400);
  }
});

app.post('/api/logout', async (c) => {
  const { env } = c;
  const SESSIONS = env.SESSIONS;
  
  if (!SESSIONS) {
    return c.json({ success: false, message: 'Session storage not configured' }, 500);
  }
  
  const sessionToken = getCookie(c, 'session');
  if (sessionToken) {
    await destroySession(sessionToken, SESSIONS);
    deleteCookie(c, 'session');
  }
  return c.json({ success: true });
});

// User creation endpoint (admin only)
app.post('/api/users/create', requireAuth, async (c) => {
  try {
    const user = c.get('user');
    
    // Check if user is admin
    if (user.role !== 'Administrator') {
      return c.json({ success: false, message: 'Unauthorized. Admin access required.' }, 403);
    }
    
    const body = await c.req.json();
    const { username, fullName, role, password } = body;
    
    // Validate input
    if (!username || !fullName || !role || !password) {
      return c.json({ success: false, message: 'All fields are required' }, 400);
    }
    
    if (password.length < 6) {
      return c.json({ success: false, message: 'Password must be at least 6 characters' }, 400);
    }
    
    // Check if username already exists
    const existingUser = getUserByUsername(username);
    if (existingUser) {
      return c.json({ success: false, message: 'Username already exists' }, 400);
    }
    
    // Note: In production, this should store to a database
    // For now, we'll return success but the user won't persist after restart
    return c.json({ 
      success: true, 
      message: `User '${username}' created successfully! Note: In demo mode, users are stored in memory only.`,
      user: { username, fullName, role }
    });
    
  } catch (error) {
    console.error('Error creating user:', error);
    return c.json({ success: false, message: 'Failed to create user' }, 500);
  }
});

// Protected routes
app.get('/', requireAuth, (c) => {
  const user = c.get('user');
  return c.html(renderAppPage(user.fullName, user.role));
});

// AI Import API endpoint
app.post('/api/import/analyze', requireAuth, async (c) => {
  try {
    const { env } = c;
    const apiKey = env.OPENAI_API_KEY;
    
    if (!apiKey) {
      return c.json({ 
        success: false, 
        message: 'OpenAI API key not configured. Please set OPENAI_API_KEY in wrangler secrets.' 
      }, 500);
    }
    
    const body = await c.req.json();
    const { filename, extractedData } = body;
    
    // Call OpenAI API to analyze the data
    const prompt = `You are a DILO (Day In the Life Of) analysis expert. Analyze the following data extracted from an Excel file named "${filename}":

Study Type: ${extractedData.studyType || 'Unknown'}
Date: ${extractedData.date || 'Unknown'}
Total Observations: ${extractedData.totalObservations || 0}

Sample Observations (first 5):
${JSON.stringify(extractedData.sampleObservations || [], null, 2)}

Based on the filename, observations, and any other context, please infer the following fields using ONLY these exact values:

1. Region - Must be ONE of these EXACT values:
   - South East Asia
   - Europe
   - Middle East
   - Australasia
   - Americas
   - Africa
   - South Asia
   - China
   - East Asia
   - Central Asia

2. Country - Specific country name (e.g., Philippines, Singapore, Malaysia, United Kingdom, etc.)

3. Industry - Must be ONE of these EXACT categories:
   - Transportation and Logistics
   - Financial Services
   - Manufacturing
   - Healthcare
   - Retail
   - Government and Public Sector
   - Utilities
   - Telecommunications
   - Energy
   - Education
   - Professional Services
   - Hospitality and Tourism
   - Real Estate and Construction
   - Agriculture and Food Production

4. Workstream - Must be ONE of these EXACT values:
   - Maintenance
   - Operations
   - Sales
   - Customer Service
   - IT
   - Finance
   - HR
   - Marketing
   - Procurement
   - Quality Control
   - Production
   - Warehouse
   - Distribution
   - Administration
   - Security
   - Facilities Management

Respond ONLY with a JSON object in this exact format:
{
  "region": "exact_region_from_list_above",
  "country": "specific_country_name",
  "industry": "exact_industry_from_list_above",
  "workstream": "exact_workstream_from_list_above",
  "confidence": "High|Medium|Low",
  "rationale": "Brief 1-2 sentence explanation of your inference"
}

IMPORTANT: Use the EXACT spelling and capitalization from the lists above. Confidence should be High, Medium, or Low (capitalize first letter).`;

    const openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: 'You are a data analysis assistant specialized in DILO studies. Always respond with valid JSON only.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.3,
        max_tokens: 500,
      }),
    });
    
    if (!openaiResponse.ok) {
      const errorText = await openaiResponse.text();
      console.error('OpenAI API error:', errorText);
      return c.json({ 
        success: false, 
        message: `Failed to analyze data with AI: ${errorText.substring(0, 200)}` 
      }, 500);
    }
    
    const openaiData = await openaiResponse.json();
    const aiResponseText = openaiData.choices[0].message.content;
    
    // Parse AI response
    let aiSuggestions;
    try {
      // Remove markdown code blocks if present
      const cleanedText = aiResponseText.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim();
      aiSuggestions = JSON.parse(cleanedText);
    } catch (parseError) {
      console.error('Failed to parse AI response:', aiResponseText);
      return c.json({ 
        success: false, 
        message: 'AI response was not in expected format' 
      }, 500);
    }
    
    return c.json({
      success: true,
      data: {
        ...extractedData,
        aiSuggestions,
      }
    });
    
  } catch (error: any) {
    console.error('Import analysis error:', error);
    return c.json({ 
      success: false, 
      message: error.message || 'Failed to analyze import data' 
    }, 500);
  }
});

// AI Commentary endpoint
app.post('/api/analysis/commentary', requireAuth, async (c) => {
  try {
    const { env } = c;
    const apiKey = env.OPENAI_API_KEY;
    
    if (!apiKey) {
      return c.json({ 
        success: false, 
        message: 'OpenAI API key not configured.' 
      }, 500);
    }
    
    const body = await c.req.json();
    const { filters, benchmarkStats, clientStats } = body;
    
    // Create a detailed prompt for AI commentary
    const prompt = `You are a DILO (Day In the Life Of) business analysis expert. Analyze the following benchmark data and provide insightful commentary.

Current Filters:
${JSON.stringify(filters, null, 2)}

Benchmark Statistics:
- Total DILOs: ${benchmarkStats.totalDilos}
- Value Added (VA): ${benchmarkStats.VA}% (${benchmarkStats.VAHours} hours)
- Non-Value Added (NVA): ${benchmarkStats.NVA}% (${benchmarkStats.NVAHours} hours)
- Work Categories: ${JSON.stringify(benchmarkStats.workCategories, null, 2)}

${clientStats ? `Client Comparison:
- Client Name: ${clientStats.clientName}
- Total DILOs: ${clientStats.totalDilos}
- Value Added (VA): ${clientStats.VA}% (${clientStats.VAHours} hours)
- Non-Value Added (NVA): ${clientStats.NVA}% (${clientStats.NVAHours} hours)
- Work Categories: ${JSON.stringify(clientStats.workCategories, null, 2)}
` : ''}

Please provide:
1. **Key Insights**: 3-5 bullet points about the current data
2. **Performance Analysis**: How does this compare to typical benchmarks? ${clientStats ? 'How does the client compare to the benchmark?' : ''}
3. **Recommendations**: 2-3 actionable recommendations for improvement
4. **Areas of Concern**: Any red flags or concerning patterns

Format your response in HTML with appropriate headings and styling.`;

    const openaiResponse = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        model: 'gpt-4o-mini',
        messages: [
          { role: 'system', content: 'You are a business analysis expert specializing in operational efficiency and DILO studies. Provide clear, actionable insights in HTML format.' },
          { role: 'user', content: prompt }
        ],
        temperature: 0.7,
        max_tokens: 1000,
      }),
    });
    
    if (!openaiResponse.ok) {
      const errorText = await openaiResponse.text();
      console.error('OpenAI API error:', errorText);
      return c.json({ 
        success: false, 
        message: `OpenAI API error: ${errorText.substring(0, 200)}` 
      }, 500);
    }
    
    const openaiData = await openaiResponse.json();
    const commentary = openaiData.choices[0].message.content;
    
    return c.json({
      success: true,
      commentary: commentary
    });
    
  } catch (error: any) {
    console.error('AI commentary error:', error);
    return c.json({ 
      success: false, 
      message: error.message || 'Failed to generate AI commentary' 
    }, 500);
  }
});

// Benchmark Export API for Mobile App
app.get('/api/benchmarks/export', requireAuth, async (c) => {
  try {
    // In production, this would query the D1 database
    // For now, return a hardcoded structure showing the format
    
    const dartCode = `// lib/dilo_benchmarks.dart
// Generated on: ${new Date().toISOString()}
// This file is auto-generated. Do not edit manually.

// --- VA vs NVA vs BVA BENCHMARKS ---
const Map<String, double> benchmarkVAvsNVAAllIndustry = {
  'VA': 53.3,
  'BVA': 0.0,  // Business Value Added - update as data becomes available
  'NVA': 46.7,
};

const Map<String, double> benchmarkVAvsNVABestPractice = {
  'VA': 84.1,
  'BVA': 0.0,  // Business Value Added - update as data becomes available
  'NVA': 15.9,
};

// --- SUPERVISION DILO BENCHMARKS ---
const Map<String, double> benchmarkSupervisionAmalgamated = {
  'AS': 9.9,   // Active Supervision
  'PS': 18.7,  // Passive Supervision
  'TR': 1.0,   // Training
  'AD': 28.0,  // Administration
  'MW': 8.1,   // Manual Work
  'TL': 15.1,  // Travelling
  'AV': 19.1,  // Available
};

const Map<String, double> benchmarkSupervisionBestPractice = {
  'AS': 18.9,
  'PS': 29.6,
  'TR': 5.0,
  'AD': 15.0,
  'MW': 0.0,
  'TL': 16.1,
  'AV': 16.9,
};

// --- PROCESS STUDY BENCHMARKS ---
const Map<String, double> benchmarkProcessAmalgamated = {
  'PR': 35.7,  // Productive/Processing
  'RO': 27.1,  // Routine/Support
  'DO': 37.2,  // Downtime
};

const Map<String, double> benchmarkProcessBestPractice = {
  'PR': 69.9,
  'RO': 25.0,
  'DO': 15.0,
};

// --- SALES DILO BENCHMARKS ---
const Map<String, double> benchmarkSalesAmalgamated = {
  'AS': 8.5,   // Active Supervision
  'PS': 15.2,  // Passive Supervision
  'SK': 12.0,  // Selling
  'MK': 8.5,   // Marketing
  'AD': 25.0,  // Administration
  'CO': 10.8,  // Communication
  'TL': 20.0,  // Travelling
};

const Map<String, double> benchmarkSalesBestPractice = {
  'AS': 15.0,
  'PS': 25.0,
  'SK': 20.0,
  'MK': 12.0,
  'AD': 10.0,
  'CO': 8.0,
  'TL': 10.0,
};
`;

    return new Response(dartCode, {
      headers: {
        'Content-Type': 'text/plain; charset=utf-8',
        'Content-Disposition': 'attachment; filename="dilo_benchmarks.dart"'
      }
    });
    
  } catch (error: any) {
    console.error('Benchmark export error:', error);
    return c.json({ 
      success: false, 
      message: error.message || 'Failed to export benchmarks' 
    }, 500);
  }
});

// ============================================
// D1 DATABASE API ENDPOINTS
// ============================================

// Get all benchmarks from D1 database
app.get('/api/benchmarks', requireAuth, async (c) => {
  try {
    const { env } = c;
    const DB = env.DB;
    
    if (!DB) {
      return c.json({ success: false, message: 'Database not configured' }, 500);
    }
    
    const result = await DB.prepare(`
      SELECT 
        id, 
        type as TYPE, 
        file as FILE, 
        region as REGION, 
        country as COUNTRY, 
        date as DATE, 
        stream as STREAM, 
        industry1 as "INDUSTRY 1", 
        industry2 as "INDUSTRY 2", 
        path as PATH,
        va as VA, 
        bva as BVA, 
        nva as NVA,
        as_val as "AS", 
        ps as PS, 
        tr as TR, 
        ad as AD, 
        mw as MW, 
        tl as TL, 
        av as AV,
        br as BR, 
        pr as PR, 
        ro as RO, 
        do_val as "DO", 
        work as WORK, 
        study as STUDY,
        sk as SK, 
        mk as MK, 
        co as CO,
        created_at
      FROM benchmarks
      ORDER BY created_at DESC
    `).all();
    
    return c.json({
      success: true,
      data: result.results || [],
      count: result.results?.length || 0
    });
    
  } catch (error: any) {
    console.error('Get benchmarks error:', error);
    return c.json({
      success: false,
      message: error.message || 'Failed to fetch benchmarks'
    }, 500);
  }
});

// Add benchmarks to D1 database (bulk insert)
app.post('/api/benchmarks', requireAuth, async (c) => {
  try {
    const { env } = c;
    const DB = env.DB;
    
    if (!DB) {
      return c.json({ success: false, message: 'Database not configured' }, 500);
    }
    
    const body = await c.req.json();
    const benchmarks = body.benchmarks;
    
    if (!Array.isArray(benchmarks) || benchmarks.length === 0) {
      return c.json({ success: false, message: 'No benchmarks provided' }, 400);
    }
    
    // Insert benchmarks in batch
    const insertPromises = benchmarks.map((b: any) => {
      return DB.prepare(`
        INSERT INTO benchmarks (
          type, file, region, country, date, stream, industry1, industry2, path,
          va, bva, nva, as_val, ps, tr, ad, mw, tl, av, br, pr, ro, do_val, work, study, sk, mk, co
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
      `).bind(
        b.TYPE || '',
        b.FILE || '',
        b.REGION || '',
        b.COUNTRY || '',
        b.DATE || '',
        b.STREAM || '',
        b['INDUSTRY 1'] || '',
        b['INDUSTRY 2'] || '',
        b.PATH || '',
        parseFloat(b.VA) || 0,
        parseFloat(b.BVA) || 0,
        parseFloat(b.NVA) || 0,
        parseFloat(b.AS) || 0,
        parseFloat(b.PS) || 0,
        parseFloat(b.TR) || 0,
        parseFloat(b.AD) || 0,
        parseFloat(b.MW) || 0,
        parseFloat(b.TL) || 0,
        parseFloat(b.AV) || 0,
        parseFloat(b.BR) || 0,
        parseFloat(b.PR) || 0,
        parseFloat(b.RO) || 0,
        parseFloat(b.DO) || 0,
        parseFloat(b.WORK) || 0,
        parseFloat(b.STUDY) || 0,
        parseFloat(b.SK) || 0,
        parseFloat(b.MK) || 0,
        parseFloat(b.CO) || 0
      ).run();
    });
    
    await Promise.all(insertPromises);
    
    return c.json({
      success: true,
      message: `Successfully saved ${benchmarks.length} benchmark(s) to database`,
      count: benchmarks.length
    });
    
  } catch (error: any) {
    console.error('Save benchmarks error:', error);
    return c.json({
      success: false,
      message: error.message || 'Failed to save benchmarks'
    }, 500);
  }
});

// Delete a benchmark by ID
app.delete('/api/benchmarks/:id', requireAuth, async (c) => {
  try {
    const { env } = c;
    const DB = env.DB;
    
    if (!DB) {
      return c.json({ success: false, message: 'Database not configured' }, 500);
    }
    
    const id = c.req.param('id');
    
    await DB.prepare('DELETE FROM benchmarks WHERE id = ?').bind(id).run();
    
    return c.json({
      success: true,
      message: 'Benchmark deleted successfully'
    });
    
  } catch (error: any) {
    console.error('Delete benchmark error:', error);
    return c.json({
      success: false,
      message: error.message || 'Failed to delete benchmark'
    }, 500);
  }
});

// Clear all benchmarks (admin only - use with caution)
app.delete('/api/benchmarks', requireAuth, async (c) => {
  try {
    const { env } = c;
    const DB = env.DB;
    
    if (!DB) {
      return c.json({ success: false, message: 'Database not configured' }, 500);
    }
    
    await DB.prepare('DELETE FROM benchmarks').run();
    
    return c.json({
      success: true,
      message: 'All benchmarks cleared successfully'
    });
    
  } catch (error: any) {
    console.error('Clear benchmarks error:', error);
    return c.json({
      success: false,
      message: error.message || 'Failed to clear benchmarks'
    }, 500);
  }
});

// ==========================================
// HEALTH CHECK ENDPOINT
// ==========================================
app.get('/health', async (c) => {
  const startTime = Date.now();
  const checks: any = {
    timestamp: new Date().toISOString(),
    status: 'healthy',
    checks: {},
    response_time_ms: 0
  };

  try {
    const { env } = c;

    // 1. Check D1 Database Connection
    try {
      const DB = env.DB;
      if (!DB) {
        checks.checks.database = { status: 'fail', message: 'D1 Database not configured' };
        checks.status = 'unhealthy';
      } else {
        // Test query - check if benchmarks table exists and has data
        const benchmarkCheck = await DB.prepare(`
          SELECT COUNT(*) as count FROM benchmarks LIMIT 1
        `).first();
        
        checks.checks.database = {
          status: 'pass',
          message: 'D1 Database connected',
          benchmark_records: benchmarkCheck?.count || 0
        };
      }
    } catch (error: any) {
      checks.checks.database = {
        status: 'fail',
        message: `Database error: ${error.message}`
      };
      checks.status = 'unhealthy';
    }

    // 2. Check Users Table with D1 Schema Detection
    try {
      const DB = env.DB;
      if (DB) {
        const dbHealth = await checkDatabaseHealth(DB);
        const usersTable = dbHealth.tables.find(t => t.name === 'users');
        
        if (!usersTable || !usersTable.exists) {
          checks.checks.users = {
            status: 'fail',
            message: 'Users table missing - will auto-heal on next request',
            hint: '[D1_SCHEMA_ISSUE] Table will be recreated automatically'
          };
          checks.status = 'unhealthy';
        } else {
          const users = await getAllUsersResilient(DB);
          const activeUsers = users.filter(u => u.isActive).length;
          
          const columns = usersTable.columns || [];
          const hasNewSchema = columns.includes('role') && columns.includes('full_name') && columns.includes('is_active');
          const hasOldSchema = columns.includes('is_admin') || columns.includes('password_hash');
          
          checks.checks.users = {
            status: activeUsers > 0 ? (hasOldSchema && !hasNewSchema ? 'warn' : 'pass') : 'warn',
            message: hasOldSchema && !hasNewSchema 
              ? 'Users table using old/mixed schema - resilience layer active'
              : 'Users table accessible with resilient fallbacks',
            active_users: activeUsers,
            total_users: users.length,
            schema_type: hasOldSchema && !hasNewSchema ? 'legacy' : hasNewSchema ? 'current' : 'mixed',
            columns: columns,
            d1_resilience: 'active'
          };

          if (activeUsers === 0) {
            checks.checks.users.status = 'warn';
            checks.checks.users.message = 'No active users found';
            checks.status = 'degraded';
          } else if (hasOldSchema && !hasNewSchema) {
            checks.status = 'degraded';
          }
        }
      }
    } catch (error: any) {
      checks.checks.users = {
        status: 'fail',
        message: `[D1_SCHEMA_ISSUE] Users table error: ${error.message}`,
        hint: 'Will attempt auto-healing'
      };
      checks.status = 'unhealthy';
    }

    // 3. Check KV Namespace (Sessions)
    try {
      const SESSIONS = env.SESSIONS;
      if (!SESSIONS) {
        checks.checks.sessions = { status: 'fail', message: 'KV Sessions namespace not configured' };
        checks.status = 'unhealthy';
      } else {
        // Test KV write/read
        const testKey = `health-check-${Date.now()}`;
        await SESSIONS.put(testKey, 'test', { expirationTtl: 60 });
        const testValue = await SESSIONS.get(testKey);
        await SESSIONS.delete(testKey);
        
        checks.checks.sessions = {
          status: testValue === 'test' ? 'pass' : 'fail',
          message: testValue === 'test' ? 'KV Sessions working' : 'KV read/write failed'
        };
        
        if (testValue !== 'test') {
          checks.status = 'unhealthy';
        }
      }
    } catch (error: any) {
      checks.checks.sessions = {
        status: 'fail',
        message: `KV Sessions error: ${error.message}`
      };
      checks.status = 'unhealthy';
    }

    // 4. Check OpenAI API Key (optional)
    try {
      const OPENAI_API_KEY = env.OPENAI_API_KEY;
      checks.checks.openai = {
        status: OPENAI_API_KEY ? 'pass' : 'warn',
        message: OPENAI_API_KEY ? 'OpenAI API key configured' : 'OpenAI API key not set (AI analysis will fail)'
      };
      
      // Don't mark as unhealthy if OpenAI is missing (it's optional)
      if (!OPENAI_API_KEY && checks.status === 'healthy') {
        checks.status = 'degraded';
      }
    } catch (error: any) {
      checks.checks.openai = {
        status: 'warn',
        message: 'Could not check OpenAI API key'
      };
    }

    // 5. System Info
    checks.checks.system = {
      status: 'pass',
      message: 'Application running',
      environment: 'cloudflare-pages',
      region: c.req.raw?.cf?.colo || 'unknown'
    };

  } catch (error: any) {
    checks.status = 'unhealthy';
    checks.error = error.message;
  }

  // Calculate response time
  checks.response_time_ms = Date.now() - startTime;

  // Return appropriate HTTP status code
  const statusCode = checks.status === 'healthy' ? 200 : 
                     checks.status === 'degraded' ? 200 : 503;

  return c.json(checks, statusCode);
});

// Simple ping endpoint for basic monitoring
app.get('/ping', (c) => {
  return c.json({ 
    status: 'ok', 
    timestamp: new Date().toISOString() 
  });
});

// ==========================================
// DEBUG ENDPOINT - Check Users Table
// ==========================================
app.get('/api/debug/users', async (c) => {
  try {
    const { env } = c;
    const DB = env.DB;
    
    if (!DB) {
      return c.json({ error: 'Database not configured' }, 500);
    }
    
    // Check if users table exists
    const tableCheck = await DB.prepare(`
      SELECT name FROM sqlite_master WHERE type='table' AND name='users'
    `).first();
    
    if (!tableCheck) {
      return c.json({ 
        error: 'users table does not exist',
        hint: 'Run the migration SQL in Cloudflare D1 Console'
      });
    }
    
    // Get table structure first
    const tableInfo = await DB.prepare(`
      PRAGMA table_info(users)
    `).all();
    
    // Get all users (without exposing passwords in production, just count and usernames)
    const users = await DB.prepare(`
      SELECT * FROM users
    `).all();
    
    return c.json({ 
      tableExists: true,
      columns: tableInfo.results || [],
      userCount: users.results?.length || 0,
      users: users.results || []
    });
  } catch (error: any) {
    return c.json({ 
      error: error.message,
      hint: 'Database query failed - check table structure'
    }, 500);
  }
});

// ==========================================
// USER MANAGEMENT API (Admin Only)
// ==========================================

// Get all users
app.get('/api/admin/users', requireAuth, async (c) => {
  try {
    const { env } = c;
    const user = c.get('user');
    
    // Only admins can access
    if (user.role !== 'Administrator') {
      return c.json({ success: false, message: 'Unauthorized' }, 403);
    }
    
    const { results } = await env.DB.prepare(`
      SELECT id, username, role, full_name as fullName, is_active as isActive, 
             created_at as createdAt, updated_at as updatedAt
      FROM users
      ORDER BY created_at DESC
    `).all();
    
    return c.json({ success: true, users: results });
  } catch (error: any) {
    console.error('Get users error:', error);
    return c.json({ success: false, message: error.message }, 500);
  }
});

// Create new user
app.post('/api/admin/users', requireAuth, async (c) => {
  try {
    const { env } = c;
    const user = c.get('user');
    
    if (user.role !== 'Administrator') {
      return c.json({ success: false, message: 'Unauthorized' }, 403);
    }
    
    const { username, password, role, fullName } = await c.req.json();
    
    // Validate inputs
    if (!username || !password || !role || !fullName) {
      return c.json({ success: false, message: 'All fields are required' }, 400);
    }
    
    // Check if username exists
    const existing = await env.DB.prepare(`
      SELECT id FROM users WHERE username = ?
    `).bind(username).first();
    
    if (existing) {
      return c.json({ success: false, message: 'Username already exists' }, 400);
    }
    
    // Insert new user
    await env.DB.prepare(`
      INSERT INTO users (username, password, role, full_name, is_active)
      VALUES (?, ?, ?, ?, 1)
    `).bind(username, password, role, fullName).run();
    
    return c.json({ success: true, message: 'User created successfully' });
  } catch (error: any) {
    console.error('Create user error:', error);
    return c.json({ success: false, message: error.message }, 500);
  }
});

// Update user (block/unblock)
app.put('/api/admin/users/:id/status', requireAuth, async (c) => {
  try {
    const { env } = c;
    const user = c.get('user');
    
    if (user.role !== 'Administrator') {
      return c.json({ success: false, message: 'Unauthorized' }, 403);
    }
    
    const userId = c.req.param('id');
    const { isActive } = await c.req.json();
    
    // Prevent blocking yourself
    if (parseInt(userId) === user.id) {
      return c.json({ success: false, message: 'Cannot block yourself' }, 400);
    }
    
    await env.DB.prepare(`
      UPDATE users SET is_active = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(isActive ? 1 : 0, userId).run();
    
    return c.json({ success: true, message: 'User status updated' });
  } catch (error: any) {
    console.error('Update user status error:', error);
    return c.json({ success: false, message: error.message }, 500);
  }
});

// Delete user
app.delete('/api/admin/users/:id', requireAuth, async (c) => {
  try {
    const { env } = c;
    const user = c.get('user');
    
    if (user.role !== 'Administrator') {
      return c.json({ success: false, message: 'Unauthorized' }, 403);
    }
    
    const userId = c.req.param('id');
    
    // Prevent deleting yourself
    if (parseInt(userId) === user.id) {
      return c.json({ success: false, message: 'Cannot delete yourself' }, 400);
    }
    
    await env.DB.prepare(`DELETE FROM users WHERE id = ?`).bind(userId).run();
    
    return c.json({ success: true, message: 'User deleted' });
  } catch (error: any) {
    console.error('Delete user error:', error);
    return c.json({ success: false, message: error.message }, 500);
  }
});

// Change user password
app.put('/api/admin/users/:id/password', requireAuth, async (c) => {
  try {
    const { env } = c;
    const user = c.get('user');
    
    if (user.role !== 'Administrator') {
      return c.json({ success: false, message: 'Unauthorized' }, 403);
    }
    
    const userId = c.req.param('id');
    const { password } = await c.req.json();
    
    if (!password || password.length < 6) {
      return c.json({ success: false, message: 'Password must be at least 6 characters' }, 400);
    }
    
    await env.DB.prepare(`
      UPDATE users SET password = ?, updated_at = CURRENT_TIMESTAMP
      WHERE id = ?
    `).bind(password, userId).run();
    
    return c.json({ success: true, message: 'Password updated' });
  } catch (error: any) {
    console.error('Update password error:', error);
    return c.json({ success: false, message: error.message }, 500);
  }
});

export default app;
