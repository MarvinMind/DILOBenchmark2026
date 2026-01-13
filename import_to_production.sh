#!/bin/bash

# Import all benchmark data to PRODUCTION D1 database
# This script imports 22 batch files (100 records each) to the remote D1 database

echo "🚀 Starting import to PRODUCTION D1 database..."
echo "📊 Total records to import: 2,171"
echo "📦 Number of batches: 22"
echo ""

# Check if import_sql directory exists
if [ ! -d "import_sql" ]; then
    echo "❌ Error: import_sql directory not found!"
    echo "   Please run: node import_benchmarks.cjs first"
    exit 1
fi

# Count successful imports
SUCCESS_COUNT=0
FAILED_COUNT=0

# Import each batch
for i in {1..22}; do
    BATCH_FILE=$(printf "import_sql/batch_%03d.sql" $i)
    
    if [ ! -f "$BATCH_FILE" ]; then
        echo "❌ Batch file not found: $BATCH_FILE"
        ((FAILED_COUNT++))
        continue
    fi
    
    echo "📤 Importing batch $i of 22..."
    
    # Execute with --remote flag to target production database
    RESULT=$(npx wrangler d1 execute webapp-benchmarks --remote --file="$BATCH_FILE" 2>&1)
    
    if echo "$RESULT" | grep -q "success"; then
        echo "   ✅ Batch $i imported successfully"
        ((SUCCESS_COUNT++))
    else
        echo "   ❌ Batch $i failed:"
        echo "$RESULT" | grep -i error | head -3
        ((FAILED_COUNT++))
    fi
    
    # Small delay to avoid rate limiting
    sleep 1
done

echo ""
echo "========================================="
echo "📊 Import Summary:"
echo "   ✅ Successful: $SUCCESS_COUNT / 22 batches"
echo "   ❌ Failed: $FAILED_COUNT / 22 batches"
echo "========================================="
echo ""

if [ $SUCCESS_COUNT -eq 22 ]; then
    echo "🎉 All batches imported successfully!"
    echo ""
    echo "📋 Next steps:"
    echo "1. Verify data:"
    echo "   npx wrangler d1 execute webapp-benchmarks --remote --command=\"SELECT COUNT(*) FROM benchmarks\""
    echo ""
    echo "2. Open your app:"
    echo "   https://dilo-benchmarking-platform.pages.dev"
    echo ""
    echo "3. Hard refresh (Ctrl+Shift+R) and login"
    echo "   You should see: 'Loaded 2172 benchmarks from database'"
else
    echo "⚠️  Some batches failed to import."
    echo ""
    echo "Troubleshooting:"
    echo "1. Check Cloudflare API token permissions"
    echo "2. Try importing failed batches manually via D1 Console:"
    echo "   https://dash.cloudflare.com/64eafbdb81651010ebdd24644fa3e2fd/d1"
fi

echo ""
