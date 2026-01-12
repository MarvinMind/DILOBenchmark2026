-- Run this SQL in Cloudflare Dashboard to create the benchmarks table
-- Go to: https://dash.cloudflare.com → D1 → webapp-benchmarks → Console

-- Create benchmarks table to store DILO observations
CREATE TABLE IF NOT EXISTS benchmarks (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    type TEXT NOT NULL,
    file TEXT,
    region TEXT,
    country TEXT,
    date TEXT,
    stream TEXT,
    industry1 TEXT,
    industry2 TEXT,
    path TEXT,
    va REAL DEFAULT 0,
    bva REAL DEFAULT 0,
    nva REAL DEFAULT 0,
    as_val REAL DEFAULT 0,
    ps REAL DEFAULT 0,
    tr REAL DEFAULT 0,
    ad REAL DEFAULT 0,
    mw REAL DEFAULT 0,
    tl REAL DEFAULT 0,
    av REAL DEFAULT 0,
    br REAL DEFAULT 0,
    pr REAL DEFAULT 0,
    ro REAL DEFAULT 0,
    do_val REAL DEFAULT 0,
    work REAL DEFAULT 0,
    study REAL DEFAULT 0,
    sk REAL DEFAULT 0,
    mk REAL DEFAULT 0,
    co REAL DEFAULT 0,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Create indexes for faster filtering
CREATE INDEX IF NOT EXISTS idx_benchmarks_type ON benchmarks(type);
CREATE INDEX IF NOT EXISTS idx_benchmarks_region ON benchmarks(region);
CREATE INDEX IF NOT EXISTS idx_benchmarks_country ON benchmarks(country);
CREATE INDEX IF NOT EXISTS idx_benchmarks_industry ON benchmarks(industry1);
CREATE INDEX IF NOT EXISTS idx_benchmarks_stream ON benchmarks(stream);
CREATE INDEX IF NOT EXISTS idx_benchmarks_path ON benchmarks(path);
CREATE INDEX IF NOT EXISTS idx_benchmarks_date ON benchmarks(date);
