// Authentication utilities for DILO Benchmarking Platform
// Updated to use Cloudflare KV for persistent sessions

export interface User {
  username: string;
  password: string;
  role: string;
  fullName: string;
}

// Demo users (in production, use database)
const users: User[] = [
  { username: 'admin', password: 'admin123', role: 'Administrator', fullName: 'Admin User' },
  { username: 'boss', password: 'boss123', role: 'Senior Consultant', fullName: 'Keith Symondson' },
  { username: 'consultant', password: 'consult123', role: 'Consultant', fullName: 'Jane Smith' },
];

export function validateUser(username: string, password: string): User | null {
  const user = users.find(u => u.username === username && u.password === password);
  return user || null;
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
    console.log(`✅ Session found in KV: ${token.substring(0, 20)}... for user: ${session.username}`);
    return session;
  } catch (error) {
    console.error('Failed to parse session data:', error);
    return null;
  }
}

// Destroy session in Cloudflare KV
export async function destroySession(token: string, kv: KVNamespace): Promise<void> {
  await kv.delete(token);
  console.log(`✅ Session deleted from KV: ${token.substring(0, 20)}...`);
}

export function getUserByUsername(username: string): User | null {
  return users.find(u => u.username === username) || null;
}
