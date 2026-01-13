// Authentication utilities for DILO Benchmarking Platform
// Using in-memory sessions (temporary - sessions cleared on deployment)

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

// In-memory session storage (cleared on deployment/restart)
// NOTE: This is temporary. Sessions will be cleared on each deployment.
// Users will need to log in again after deployment.
const sessions = new Map<string, { username: string; created: number }>();

// Create session (in-memory)
export function createSession(username: string): string {
  const token = generateSessionToken(username);
  sessions.set(token, { username, created: Date.now() });
  console.log(`✅ Session created (in-memory): ${token.substring(0, 20)}...`);
  return token;
}

// Get session (in-memory)
export function getSession(token: string): { username: string; created: number } | null {
  const session = sessions.get(token);
  
  if (!session) {
    console.log(`❌ Session not found: ${token.substring(0, 20)}...`);
    return null;
  }
  
  // Check if session expired (24 hours)
  const now = Date.now();
  const sessionAge = now - session.created;
  const maxAge = 24 * 60 * 60 * 1000; // 24 hours
  
  if (sessionAge > maxAge) {
    console.log(`⏰ Session expired: ${token.substring(0, 20)}...`);
    sessions.delete(token);
    return null;
  }
  
  return session;
}

// Destroy session
export function destroySession(token: string): void {
  sessions.delete(token);
  console.log(`🗑️ Session destroyed: ${token.substring(0, 20)}...`);
}

export function getUserByUsername(username: string): User | null {
  return users.find(u => u.username === username) || null;
}
