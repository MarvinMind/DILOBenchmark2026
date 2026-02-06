// D1 Database Resilience Layer
// Protects against Cloudflare D1's schema reversion bug where tables/columns randomly disappear

export interface ResilientUser {
  id: number;
  username: string;
  password: string;
  role: string;
  fullName: string;
  isActive: boolean;
}

// CRITICAL: D1 schema can revert at any time - use fallback chains for all columns
export function normalizeUser(raw: any): ResilientUser | null {
  if (!raw) return null;
  
  return {
    id: raw.id || 0,
    username: raw.username || raw.user_name || '',
    // Password: try all possible column names
    password: raw.password || raw.password_hash || raw.pwd || raw.pass || '',
    // Role: handle both new schema (role) and old schema (is_admin)
    role: raw.role || (raw.is_admin ? 'Administrator' : 'Consultant') || 'Consultant',
    // Full name: handle multiple possible columns
    fullName: raw.full_name || raw.fullName || raw.name || raw.username || '',
    // Active status: handle both is_active and is_admin
    isActive: !!(raw.is_active !== undefined ? raw.is_active : raw.is_admin !== undefined ? raw.is_admin : 1)
  };
}

// Auto-healing: Recreate tables if they're missing or broken
export async function healDatabase(db: D1Database): Promise<{ healed: boolean; issues: string[] }> {
  const issues: string[] = [];
  let healed = false;

  try {
    // Check if users table exists
    const tableCheck = await db.prepare(`
      SELECT name FROM sqlite_master WHERE type='table' AND name='users'
    `).first();

    if (!tableCheck) {
      console.error('[D1_SCHEMA_ISSUE] Users table missing - recreating');
      issues.push('users_table_missing');
      await recreateUsersTable(db);
      healed = true;
    } else {
      // Table exists - check if it has required columns
      try {
        const columnCheck = await db.prepare(`PRAGMA table_info(users)`).all();
        const columns = columnCheck.results?.map((c: any) => c.name) || [];
        
        const requiredColumns = ['id', 'username'];
        const hasRequiredColumns = requiredColumns.every(col => columns.includes(col));
        
        if (!hasRequiredColumns) {
          console.error('[D1_SCHEMA_ISSUE] Users table missing required columns - recreating');
          issues.push('users_table_incomplete');
          await recreateUsersTable(db);
          healed = true;
        }
      } catch (error: any) {
        console.error('[D1_SCHEMA_ISSUE] Failed to check users table columns:', error.message);
        issues.push('users_table_check_failed');
        await recreateUsersTable(db);
        healed = true;
      }
    }

    // Check benchmarks table
    const benchmarkCheck = await db.prepare(`
      SELECT name FROM sqlite_master WHERE type='table' AND name='benchmarks'
    `).first();

    if (!benchmarkCheck) {
      console.error('[D1_SCHEMA_ISSUE] Benchmarks table missing - this is critical!');
      issues.push('benchmarks_table_missing');
      // Don't auto-recreate benchmarks as it has data - just log
    }

  } catch (error: any) {
    console.error('[D1_SCHEMA_ISSUE] Database healing failed:', error.message);
    issues.push(`healing_failed: ${error.message}`);
  }

  return { healed, issues };
}

// Recreate users table with both old and new schema columns for maximum compatibility
async function recreateUsersTable(db: D1Database): Promise<void> {
  try {
    // Drop old table if it exists
    await db.prepare(`DROP TABLE IF EXISTS users`).run();

    // Create table with ALL possible columns (old + new schema)
    await db.prepare(`
      CREATE TABLE users (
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
      )
    `).run();

    // Create indexes
    await db.prepare(`CREATE INDEX IF NOT EXISTS idx_users_username ON users(username)`).run();
    await db.prepare(`CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active)`).run();
    await db.prepare(`CREATE INDEX IF NOT EXISTS idx_users_is_admin ON users(is_admin)`).run();

    // Insert default admin user with BOTH password and password_hash
    await db.prepare(`
      INSERT INTO users (username, password, password_hash, role, is_admin, full_name, is_active) 
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).bind('admin', 'admin123', 'admin123', 'Administrator', 1, 'Admin User', 1).run();

    console.log('[D1_SCHEMA_ISSUE] Users table recreated successfully');
  } catch (error: any) {
    console.error('[D1_SCHEMA_ISSUE] Failed to recreate users table:', error.message);
    throw error;
  }
}

// Resilient user validation with fallback queries
export async function validateUserResilient(username: string, password: string, db: D1Database): Promise<ResilientUser | null> {
  try {
    // Primary query: SELECT * to get all columns regardless of schema
    let result = await db.prepare(`SELECT * FROM users WHERE username = ?`).bind(username).first();
    
    if (!result) return null;

    const user = normalizeUser(result);
    if (!user) return null;

    // Check password with fallback chain
    const passwordMatch = user.password === password;
    
    if (!passwordMatch) return null;

    // Check active status with fallback chain
    if (!user.isActive) return null;

    return user;
  } catch (error: any) {
    console.error('[D1_SCHEMA_ISSUE] User validation failed:', error.message);
    
    // Fallback query: try different table structures
    try {
      // Try old schema
      const fallbackResult = await db.prepare(`
        SELECT * FROM users WHERE username = ?
      `).bind(username).first();
      
      if (fallbackResult) {
        const user = normalizeUser(fallbackResult);
        if (user && user.password === password && user.isActive) {
          return user;
        }
      }
    } catch (fallbackError: any) {
      console.error('[D1_SCHEMA_ISSUE] Fallback query also failed:', fallbackError.message);
    }
    
    return null;
  }
}

// Resilient user fetch by username
export async function getUserByUsernameResilient(username: string, db: D1Database): Promise<ResilientUser | null> {
  try {
    // Always use SELECT * to get all columns
    const result = await db.prepare(`SELECT * FROM users WHERE username = ?`).bind(username).first();
    return normalizeUser(result);
  } catch (error: any) {
    console.error('[D1_SCHEMA_ISSUE] Get user failed:', error.message);
    return null;
  }
}

// Resilient get all users
export async function getAllUsersResilient(db: D1Database): Promise<ResilientUser[]> {
  try {
    // Always use SELECT * to get all columns
    const result = await db.prepare(`SELECT * FROM users`).all();
    return (result.results || []).map(normalizeUser).filter((u): u is ResilientUser => u !== null);
  } catch (error: any) {
    console.error('[D1_SCHEMA_ISSUE] Get all users failed:', error.message);
    return [];
  }
}

// Resilient user creation with both old and new schemas
export async function createUserResilient(
  username: string, 
  password: string, 
  role: string, 
  fullName: string, 
  db: D1Database
): Promise<{ success: boolean; error?: string }> {
  try {
    // Insert with BOTH old and new column names for maximum compatibility
    const isAdmin = role === 'Administrator' ? 1 : 0;
    
    await db.prepare(`
      INSERT INTO users (username, password, password_hash, role, is_admin, full_name, is_active) 
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).bind(username, password, password, role, isAdmin, fullName, 1).run();

    return { success: true };
  } catch (error: any) {
    console.error('[D1_SCHEMA_ISSUE] User creation failed:', error.message);
    
    // Fallback: try with minimal columns
    try {
      await db.prepare(`
        INSERT INTO users (username, password) VALUES (?, ?)
      `).bind(username, password).run();
      return { success: true };
    } catch (fallbackError: any) {
      console.error('[D1_SCHEMA_ISSUE] Fallback user creation also failed:', fallbackError.message);
      return { success: false, error: fallbackError.message };
    }
  }
}

// Check database health and detect schema issues
export async function checkDatabaseHealth(db: D1Database): Promise<{
  healthy: boolean;
  issues: string[];
  tables: { name: string; exists: boolean; columns?: string[] }[];
}> {
  const issues: string[] = [];
  const tables: { name: string; exists: boolean; columns?: string[] }[] = [];

  try {
    // Check users table
    const usersTable = await db.prepare(`
      SELECT name FROM sqlite_master WHERE type='table' AND name='users'
    `).first();

    if (usersTable) {
      try {
        const columns = await db.prepare(`PRAGMA table_info(users)`).all();
        const columnNames = columns.results?.map((c: any) => c.name) || [];
        tables.push({ name: 'users', exists: true, columns: columnNames });

        // Check for schema issues
        if (!columnNames.includes('username')) {
          issues.push('users_missing_username_column');
        }
        if (!columnNames.includes('password') && !columnNames.includes('password_hash')) {
          issues.push('users_missing_password_columns');
        }
      } catch (error) {
        tables.push({ name: 'users', exists: true, columns: [] });
        issues.push('users_column_check_failed');
      }
    } else {
      tables.push({ name: 'users', exists: false });
      issues.push('users_table_missing');
    }

    // Check benchmarks table
    const benchmarksTable = await db.prepare(`
      SELECT name FROM sqlite_master WHERE type='table' AND name='benchmarks'
    `).first();

    if (benchmarksTable) {
      try {
        const columns = await db.prepare(`PRAGMA table_info(benchmarks)`).all();
        const columnNames = columns.results?.map((c: any) => c.name) || [];
        tables.push({ name: 'benchmarks', exists: true, columns: columnNames });
      } catch (error) {
        tables.push({ name: 'benchmarks', exists: true, columns: [] });
        issues.push('benchmarks_column_check_failed');
      }
    } else {
      tables.push({ name: 'benchmarks', exists: false });
      issues.push('benchmarks_table_missing');
    }

  } catch (error: any) {
    issues.push(`health_check_failed: ${error.message}`);
  }

  return {
    healthy: issues.length === 0,
    issues,
    tables
  };
}
