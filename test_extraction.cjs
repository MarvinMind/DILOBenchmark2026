#!/usr/bin/env node

const XLSX = require('xlsx');
const fs = require('fs');
const path = require('path');

const filePath = '/home/user/uploaded_files/20240920 - Finatra - DILO of an AO - Ciledug Branch - Yoga.xlsx';

console.log('🔍 Testing DILO Extraction');
console.log('File:', filePath);
console.log('='.repeat(60));

if (!fs.existsSync(filePath)) {
    console.error('❌ File not found:', filePath);
    process.exit(1);
}

const workbook = XLSX.readFile(filePath);

// Check sheet names
console.log('\n📋 Available sheets:', workbook.SheetNames);

// Read DILO sheet
const diloSheet = workbook.Sheets['DILO'];
if (!diloSheet) {
    console.error('❌ DILO sheet not found');
    process.exit(1);
}

// Extract study type from cell I2
const studyTypeCell = diloSheet['I2'];
const studyType = studyTypeCell ? studyTypeCell.v : 'Unknown';
console.log('\n📊 Study Type (from I2):', studyType);

// Read CHARTS sheet
const chartsSheet = workbook.Sheets['CHARTS'];
if (!chartsSheet) {
    console.error('❌ CHARTS sheet not found');
    process.exit(1);
}

// Parse CHARTS sheet as 2D array
const chartsData = XLSX.utils.sheet_to_json(chartsSheet, { header: 1 });

console.log('\n📊 CHARTS Sheet Structure:');
console.log('Total rows:', chartsData.length);
console.log('\nFirst 20 rows:');
for (let i = 0; i < Math.min(20, chartsData.length); i++) {
    console.log(`Row ${i + 1}:`, JSON.stringify(chartsData[i]));
}

// Helper function to find value by label
function findValueByLabel(data, labelPatterns, valueOffset = 1) {
    console.log(`\n🔍 Searching for: ${labelPatterns.join(', ')}`);
    
    for (let rowIdx = 0; rowIdx < data.length; rowIdx++) {
        const row = data[rowIdx];
        if (!row) continue;
        
        for (let colIdx = 0; colIdx < row.length; colIdx++) {
            const cellValue = String(row[colIdx] || '').trim();
            
            // Check if cell matches any label pattern
            for (const pattern of labelPatterns) {
                const cellUpper = cellValue.toUpperCase();
                const patternUpper = pattern.toUpperCase();
                
                // Match exact code or code with delimiter
                const isExactMatch = cellUpper === patternUpper;
                const startsWithCode = cellUpper.startsWith(patternUpper + ':') || 
                                       cellUpper.startsWith(patternUpper + ' -') ||
                                       cellUpper.startsWith(patternUpper + ' ');
                
                if (isExactMatch || startsWithCode) {
                    console.log(`  ✅ Found label "${pattern}" at row ${rowIdx + 1}, col ${colIdx + 1}: "${cellValue}"`);
                    
                    // Look for numeric value to the right
                    for (let offset = 1; offset <= 5; offset++) {
                        const valueCell = row[colIdx + offset];
                        console.log(`    Checking offset ${offset}: col ${colIdx + offset + 1} = ${valueCell} (type: ${typeof valueCell})`);
                        if (typeof valueCell === 'number' && valueCell > 0) {
                            console.log(`    ✅ Found value: ${valueCell}`);
                            return valueCell;
                        }
                    }
                    
                    // Also look BELOW the label (same column, next row)
                    if (data[rowIdx + 1]) {
                        const valueBelowCell = data[rowIdx + 1][colIdx];
                        console.log(`    Checking below: row ${rowIdx + 2}, col ${colIdx + 1} = ${valueBelowCell} (type: ${typeof valueBelowCell})`);
                        if (typeof valueBelowCell === 'number' && valueBelowCell > 0) {
                            console.log(`    ✅ Found value BELOW: ${valueBelowCell}`);
                            return valueBelowCell;
                        }
                    }
                }
            }
        }
    }
    
    console.log(`  ❌ No value found for: ${labelPatterns.join(', ')}`);
    return 0;
}

// Test extraction
console.log('\n' + '='.repeat(60));
console.log('🧪 TESTING EXTRACTION');
console.log('='.repeat(60));

const totals = {};

// Common totals
totals.VA = findValueByLabel(chartsData, ['VA', 'Value Added Activity']);
totals.BVA = findValueByLabel(chartsData, ['BVA', 'Business Value Added']);
totals.NVA = findValueByLabel(chartsData, ['NVA', 'Non-Value Added Activity', 'Non Value Added Activity']);

// Sales-specific (this is a Sales DILO)
totals.AS = findValueByLabel(chartsData, ['AS', 'Active Sales']);
totals.PS = findValueByLabel(chartsData, ['PS', 'Passive Sales']);
totals.SK = findValueByLabel(chartsData, ['SK', 'Product/Service Related', 'Service Related']);
totals.MK = findValueByLabel(chartsData, ['MK', 'Marketing & Merchandising', 'Marketing']);
totals.AD = findValueByLabel(chartsData, ['AD', 'Administration']);
totals.CO = findValueByLabel(chartsData, ['CO', 'Collections & Payments', 'Collections']);
totals.TL = findValueByLabel(chartsData, ['TL', 'Traveling', 'Travel']);
totals.AV = findValueByLabel(chartsData, ['AV', 'Available']);

console.log('\n' + '='.repeat(60));
console.log('📊 EXTRACTION RESULTS:');
console.log('='.repeat(60));
console.log(JSON.stringify(totals, null, 2));

console.log('\n✅ Expected values for Finatra Sales DILO:');
console.log('AS=0.00, PS=0.28, SK=0.70, MK=0.08, AD=1.62, CO=0.08, TL=1.05, AV=2.37');
