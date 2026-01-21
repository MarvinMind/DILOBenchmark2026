// Authentication utilities for DILO Benchmarking Platform
// Using Cloudflare KV for persistent sessions across deployments

export interface User {
  id?: number;
  username: string;
  password: string;
  role: string;
  fullName: string;
  isActive?: boolean;
  createdAt?: string;
  updatedAt?: string;
}

// Validate user against D1 database
export async function validateUser(username: string, password: string, db: D1Database): Promise<User | null> {
  try {
    const result = await db.prepare(`
      SELECT id, username, password, role, full_name as fullName, is_active as isActive, created_at as createdAt, updated_at as updatedAt
      FROM users 
      WHERE username = ? AND password = ? AND is_active = 1
    `).bind(username, password).first();
    
    if (!result) {
      return null;
    }
    
    return {
      id: result.id as number,
      username: result.username as string,
      password: result.password as string,
      role: result.role as string,
      fullName: result.fullName as string,
      isActive: result.isActive === 1,
      createdAt: result.createdAt as string,
      updatedAt: result.updatedAt as string
    };
  } catch (error) {
    console.error('validateUser error:', error);
    return null;
  }
}

export function generateSessionToken(username: string): string {
  return `${username}-${Date.now()}-${Math.random().toString(36).substring(2)}`;
}

// Create session in Cloudflare KV (persistent across deployments and worker instances)
export async function createSession(username: string, kv: KVNamespace): Promise<string> {
  const token = generateSessionToken(username);
  const sessionData = JSON.stringify({ username, created: Date.now() });
  
  // Store in KV with 24 hour expiration
  await kv.put(token, sessionData, {
    expirationTtl: 24 * 60 * 60 // 24 hours
  });
  
  console.log(`✅ Session created in KV: ${token.substring(0, 20)}...`);
  return token;
}

// Get session from Cloudflare KV
export async function getSession(token: string, kv: KVNamespace): Promise<{ username: string; created: number } | null> {
  const sessionData = await kv.get(token);
  
  if (!sessionData) {
    console.log(`❌ Session not found in KV: ${token.substring(0, 20)}...`);
    return null;
  }
  
  try {
    const session = JSON.parse(sessionData);
    return session;
  } catch (error) {
    console.error('Error parsing session data:', error);
    return null;
  }
}

// Destroy session
export async function destroySession(token: string, kv: KVNamespace): Promise<void> {
  await kv.delete(token);
  console.log(`🗑️ Session destroyed: ${token.substring(0, 20)}...`);
}

export async function getUserByUsername(username: string, db: D1Database): Promise<User | null> {
  try {
    const result = await db.prepare(`
      SELECT id, username, password, role, full_name as fullName, is_active as isActive, created_at as createdAt, updated_at as updatedAt
      FROM users 
      WHERE username = ?
    `).bind(username).first();
    
    if (!result) {
      return null;
    }
    
    return {
      id: result.id as number,
      username: result.username as string,
      password: result.password as string,
      role: result.role as string,
      fullName: result.fullName as string,
      isActive: result.isActive === 1,
      createdAt: result.createdAt as string,
      updatedAt: result.updatedAt as string
    };
  } catch (error) {
    console.error('getUserByUsername error:', error);
    return null;
  }
}
