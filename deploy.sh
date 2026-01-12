#!/bin/bash

# DILO Benchmarking Platform - Production Deployment Script
# Run this AFTER setting up D1 database in Cloudflare Dashboard

echo "🚀 DILO Benchmarking Platform - Production Deployment"
echo "=================================================="
echo ""

# Check if we're in the right directory
if [ ! -f "wrangler.jsonc" ]; then
    echo "❌ Error: wrangler.jsonc not found. Please run this script from /home/user/webapp"
    exit 1
fi

echo "📦 Step 1: Building application..."
npm run build

if [ $? -ne 0 ]; then
    echo "❌ Build failed. Please fix errors and try again."
    exit 1
fi

echo "✅ Build successful!"
echo ""

echo "🔍 Step 2: Verifying D1 database configuration..."
DB_ID=$(grep -A 3 'd1_databases' wrangler.jsonc | grep 'database_id' | cut -d'"' -f4)

if [ -z "$DB_ID" ]; then
    echo "❌ Error: database_id not found in wrangler.jsonc"
    echo "Please ensure D1 database is configured."
    exit 1
fi

echo "✅ Database ID found: $DB_ID"
echo ""

echo "⚠️  IMPORTANT: Before deploying, ensure you have:"
echo "   1. Created the D1 database 'webapp-benchmarks' in Cloudflare Dashboard"
echo "   2. Run the migration SQL from MANUAL_MIGRATION.sql in the Console"
echo "   3. Verified the table exists: SELECT name FROM sqlite_master WHERE type='table';"
echo ""
read -p "Have you completed these steps? (y/n) " -n 1 -r
echo ""

if [[ ! $REPLY =~ ^[Yy]$ ]]; then
    echo "❌ Deployment cancelled. Please complete the D1 setup first."
    echo "📖 See PRODUCTION_D1_SETUP.md for detailed instructions."
    exit 1
fi

echo "🚀 Step 3: Deploying to Cloudflare Pages..."
npx wrangler pages deploy dist --project-name dilo-benchmarking-platform

if [ $? -ne 0 ]; then
    echo "❌ Deployment failed. Please check errors above."
    exit 1
fi

echo ""
echo "✅ Deployment successful!"
echo ""
echo "🎯 Next Steps:"
echo "   1. Visit: https://dilo-benchmarking-platform.pages.dev"
echo "   2. Login: admin / admin123"
echo "   3. Test AI Import → Upload DILO → Process → Append"
echo "   4. Refresh browser → Verify data persists!"
echo ""
echo "📊 Your benchmark data is now stored in Cloudflare D1 Database!"
echo "   Database: webapp-benchmarks"
echo "   ID: $DB_ID"
echo ""
