// Authentication utilities for DILO Benchmarking Platform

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

// In-memory session storage (use KV or D1 in production)
const sessions = new Map<string, { username: string; created: number }>();

export function validateUser(username: string, password: string): User | null {
  const user = users.find(u => u.username === username && u.password === password);
  return user || null;
}

export function generateSessionToken(username: string): string {
  return `${username}-${Date.now()}-${Math.random().toString(36).substring(2)}`;
}

export function createSession(username: string): string {
  const token = generateSessionToken(username);
  sessions.set(token, { username, created: Date.now() });
  console.log(`✅ Session created for ${username}. Total sessions: ${sessions.size}`);
  return token;
}

export function getSession(token: string): { username: string; created: number } | null {
  const session = sessions.get(token);
  if (!session) {
    console.log(`❌ Session not found. Total sessions in memory: ${sessions.size}`);
    return null;
  }
  
  // Check if session expired (24 hours)
  const age = Date.now() - session.created;
  if (age > 24 * 60 * 60 * 1000) {
    sessions.delete(token);
    console.log(`⏰ Session expired (age: ${Math.round(age / 1000 / 60)} minutes)`);
    return null;
  }
  
  return session;
}

export function destroySession(token: string): void {
  sessions.delete(token);
}

export function getUserByUsername(username: string): User | null {
  return users.find(u => u.username === username) || null;
}
