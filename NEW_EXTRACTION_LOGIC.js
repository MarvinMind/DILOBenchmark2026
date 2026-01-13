// ============================================
// NEW EXTRACTION LOGIC - EXACT MATCHING ONLY
// ============================================

// Step 1: Detect study type from Charts sheet title
function detectStudyTypeFromCharts(chartsSheet) {
    // Convert sheet to JSON to search for title
    const chartsData = XLSX.utils.sheet_to_json(chartsSheet, { header: 1 });
    
    // Search first 15 rows for study type keywords
    const studyKeywords = {
        'SALES': 'Sales',
        'SUPERVISION': 'Supervision',
        'PLANNING': 'Planning',
        'PRODUCTION': 'Production',
        'MAINTENANCE': 'Maintenance',
        'PROCESS': 'Process'
    };
    
    for (let rowIdx = 0; rowIdx < Math.min(15, chartsData.length); rowIdx++) {
        const row = chartsData[rowIdx];
        if (!row) continue;
        
        for (let colIdx = 0; colIdx < row.length; colIdx++) {
            const cellValue = String(row[colIdx] || '').trim().toUpperCase();
            
            // Check if cell contains study type keyword
            for (const [keyword, studyType] of Object.entries(studyKeywords)) {
                if (cellValue.includes(keyword) && cellValue.includes('DILO')) {
                    console.log(`  ✅ Detected study type from Charts sheet: "${studyType}" (found "${cellValue}")`);
                    return studyType;
                }
            }
        }
    }
    
    return null; // Not found
}

// Step 2: Find exact code match and extract adjacent value
function findExactCodeValue(data, code) {
    console.log(`  🔍 Searching for exact code: "${code}"`);
    
    for (let rowIdx = 0; rowIdx < data.length; rowIdx++) {
        const row = data[rowIdx];
        if (!row) continue;
        
        for (let colIdx = 0; colIdx < row.length; colIdx++) {
            const cellValue = String(row[colIdx] || '').trim();
            
            // EXACT MATCH ONLY - no partial matches!
            if (cellValue === code || cellValue === `${code}:` || cellValue === `${code} -`) {
                console.log(`    ✓ Found code "${code}" at row ${rowIdx + 1}, col ${colIdx + 1}`);
                
                // Look for numeric value in next 5 cells (right side)
                for (let offset = 1; offset <= 5; offset++) {
                    const valueCell = row[colIdx + offset];
                    
                    if (typeof valueCell === 'number' && !isNaN(valueCell)) {
                        console.log(`    ✓ Found value: ${valueCell} (offset ${offset})`);
                        return valueCell;
                    }
                }
                
                // If no value found to the right, log it
                console.log(`    ⚠️ Code "${code}" found but no numeric value in adjacent cells`);
            }
        }
    }
    
    console.log(`    ❌ Code "${code}" not found in data`);
    return 0;
}

// Step 3: Extract values based on study type
function extractByStudyType(chartsData, studyType) {
    console.log(`📊 Extracting values for ${studyType} DILO...`);
    
    const totals = {
        VA: 0, BVA: 0, NVA: 0,
        AS: 0, PS: 0, TR: 0, AD: 0, MW: 0, TL: 0, AV: 0, BR: 0,
        PR: 0, RO: 0, DO: 0,
        SK: 0, MK: 0, CO: 0,
        WORK: 0, STUDY: 0
    };
    
    // Always extract VA/BVA/NVA (common to all types)
    totals.VA = findExactCodeValue(chartsData, 'VA');
    totals.BVA = findExactCodeValue(chartsData, 'BVA');
    totals.NVA = findExactCodeValue(chartsData, 'NVA');
    
    // Extract study-specific codes
    if (studyType === 'Sales') {
        console.log('  → Extracting Sales codes: AS, PS, SK, MK, AD, CO, TL, AV');
        totals.AS = findExactCodeValue(chartsData, 'AS');
        totals.PS = findExactCodeValue(chartsData, 'PS');
        totals.SK = findExactCodeValue(chartsData, 'SK');
        totals.MK = findExactCodeValue(chartsData, 'MK');
        totals.AD = findExactCodeValue(chartsData, 'AD');
        totals.CO = findExactCodeValue(chartsData, 'CO');
        totals.TL = findExactCodeValue(chartsData, 'TL');
        totals.AV = findExactCodeValue(chartsData, 'AV');
        
    } else if (studyType === 'Supervision') {
        console.log('  → Extracting Supervision codes: AS, PS, TR, AD, MW, TL, AV, BR');
        totals.AS = findExactCodeValue(chartsData, 'AS');
        totals.PS = findExactCodeValue(chartsData, 'PS');
        totals.TR = findExactCodeValue(chartsData, 'TR');
        totals.AD = findExactCodeValue(chartsData, 'AD');
        totals.MW = findExactCodeValue(chartsData, 'MW');
        totals.TL = findExactCodeValue(chartsData, 'TL');
        totals.AV = findExactCodeValue(chartsData, 'AV');
        totals.BR = findExactCodeValue(chartsData, 'BR');
        
    } else if (studyType === 'Process' || studyType === 'Maintenance') {
        console.log('  → Extracting Process/Maintenance codes: PR, RO, DO');
        totals.PR = findExactCodeValue(chartsData, 'PR');
        totals.RO = findExactCodeValue(chartsData, 'RO');
        totals.DO = findExactCodeValue(chartsData, 'DO');
        
    } else if (studyType === 'Production') {
        console.log('  → Extracting Production codes: PR, SU, DO, SL, QL');
        totals.PR = findExactCodeValue(chartsData, 'PR');
        totals.RO = findExactCodeValue(chartsData, 'SU'); // SU stored in RO field for now
        totals.DO = findExactCodeValue(chartsData, 'DO');
        // SL and QL not in current schema
        
    } else if (studyType === 'Planning') {
        console.log('  → Extracting Planning codes: PL, SC, TE, AD, ME, RC, TL, AV');
        // PL, SC, TE, ME, RC not in current schema
        totals.AD = findExactCodeValue(chartsData, 'AD');
        totals.TL = findExactCodeValue(chartsData, 'TL');
        totals.AV = findExactCodeValue(chartsData, 'AV');
    }
    
    // Log extracted values
    console.log(`✅ Extraction complete for ${studyType}:`);
    console.log(`   VA=${totals.VA}, BVA=${totals.BVA}, NVA=${totals.NVA}`);
    
    if (studyType === 'Sales') {
        console.log(`   AS=${totals.AS}, PS=${totals.PS}, SK=${totals.SK}, MK=${totals.MK}`);
        console.log(`   AD=${totals.AD}, CO=${totals.CO}, TL=${totals.TL}, AV=${totals.AV}`);
    } else if (studyType === 'Supervision') {
        console.log(`   AS=${totals.AS}, PS=${totals.PS}, TR=${totals.TR}, AD=${totals.AD}, MW=${totals.MW}`);
        console.log(`   TL=${totals.TL}, AV=${totals.AV}, BR=${totals.BR}`);
    } else if (studyType === 'Process' || studyType === 'Maintenance') {
        console.log(`   PR=${totals.PR}, RO=${totals.RO}, DO=${totals.DO}`);
    }
    
    return totals;
}

// Step 4: Main extraction flow (replace existing code)
// After parsing CHARTS sheet:
const chartsData = XLSX.utils.sheet_to_json(chartsSheet, { header: 1 });

// Detect study type from Charts sheet title first
let studyType = detectStudyTypeFromCharts(chartsSheet);

// Fallback to cell I2 if not found in Charts
if (!studyType) {
    studyType = diloSheet['I2'] ? diloSheet['I2'].v : 'Supervision';
    console.log(`  ⚠️ Study type not found in Charts sheet, using I2: "${studyType}"`);
} else {
    console.log(`  ✅ Study type detected from Charts sheet: "${studyType}"`);
}

// Extract values using new logic
const totals = extractByStudyType(chartsData, studyType);

// Continue with AI analysis and display...
