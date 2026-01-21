-- Create users table for authentication and management
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  username TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL,
  role TEXT NOT NULL,
  full_name TEXT NOT NULL,
  is_active INTEGER DEFAULT 1,  -- 1 = active, 0 = blocked
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Create index on username for faster lookups
CREATE INDEX IF NOT EXISTS idx_users_username ON users(username);
CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active);

-- Insert default admin user (password: admin123)
INSERT OR IGNORE INTO users (username, password, role, full_name, is_active) 
VALUES ('admin', 'admin123', 'Administrator', 'Admin User', 1);

-- Insert default demo users
INSERT OR IGNORE INTO users (username, password, role, full_name, is_active) 
VALUES ('boss', 'boss123', 'Senior Consultant', 'Keith Symondson', 1);

INSERT OR IGNORE INTO users (username, password, role, full_name, is_active) 
VALUES ('consultant', 'consult123', 'Consultant', 'Jane Smith', 1);
