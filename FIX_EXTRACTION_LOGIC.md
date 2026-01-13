# Fix: AI Extraction Making Up Numbers

## 🐛 Root Cause

The `findValueByLabel()` function uses **partial matching** which causes false positives:

```javascript
// CURRENT (BROKEN):
if (cellValue === pattern.toUpperCase() || 
    cellValue.includes(pattern.toUpperCase())) {  // ← This is the problem!
```

### Examples of False Matches:
- Searching for "AS" → matches "P**AS**SIVE Sales" → extracts wrong value
- Searching for "AD" → matches "Value **AD**ded Activity" → extracts VA value  
- Searching for "TR" → matches "Cen**TR**al Administration" → extracts wrong value
- Searching for "PR" → matches "**PR**ocess Study" → extracts header value

## ✅ Solution

### 1. Use Exact Matching Only

```javascript
// NEW (WORKING):
// Only match if the ENTIRE cell equals the pattern (no partial matches)
const cellText = String(row[colIdx] || '').trim();

// Exact match patterns - must be the only text in the cell
const exactMatches = ['VA', 'BVA', 'NVA', 'AS', 'PS', 'TR', 'AD', 'MW', 'TL', 'AV', 'BR', 'PR', 'RO', 'DO', 'SK', 'MK', 'CO'];

if (exactMatches.includes(cellText)) {
    // This is a real field label
    // Extract adjacent value
}
```

### 2. Validate by Study Type

```javascript
// Only extract fields relevant to the study type

if (studyType === 'Sales') {
    // Only extract Sales fields
    totals.AS = findValue('AS');
    totals.PS = findValue('PS');
    totals.SK = findValue('SK');
    totals.MK = findValue('MK');
    totals.AD = findValue('AD');
    totals.CO = findValue('CO');
    totals.TL = findValue('TL');
    totals.AV = findValue('AV');
    // DO NOT extract TR, MW, PR, RO, DO (not in Sales DILOs)
    
} else if (studyType === 'Supervision') {
    // Only extract Supervision fields
    totals.AS = findValue('AS');
    totals.PS = findValue('PS');
    totals.TR = findValue('TR');
    totals.AD = findValue('AD');
    totals.MW = findValue('MW');
    totals.TL = findValue('TL');
    totals.AV = findValue('AV');
    totals.BR = findValue('BR');
    // DO NOT extract SK, MK, CO, PR, RO, DO
    
} else if (studyType === 'Process' || studyType === 'Maintenance') {
    // Only extract Process fields
    totals.PR = findValue('PR');
    totals.RO = findValue('RO');
    totals.DO = findValue('DO');
    // DO NOT extract AS, PS, TR, AD, MW, SK, MK, CO
}

// VA/BVA/NVA are common to all study types
totals.VA = findValue('VA');
totals.BVA = findValue('BVA');
totals.NVA = findValue('NVA');
```

### 3. Better Label Recognition

For longer labels, use word boundaries:

```javascript
// For descriptive labels like "Active Sales"
function matchesLabel(cellValue, shortCode, longLabels) {
    const upper = cellValue.trim().toUpperCase();
    
    // Exact match for short codes
    if (upper === shortCode) return true;
    
    // Exact match for long labels
    for (const label of longLabels) {
        if (upper === label.toUpperCase()) return true;
    }
    
    return false;
}

// Usage:
if (matchesLabel(cellValue, 'AS', ['Active Sales', 'Active Supervision'])) {
    // Extract value
}
```

## 📊 Expected Behavior After Fix

### Sales DILO:
- ✅ Should extract: VA, BVA, NVA, AS, PS, SK, MK, AD, CO, TL, AV
- ❌ Should NOT extract: TR, MW, BR, PR, RO, DO
- Third chart should show Sales categories, NOT "#CALC!"

### Supervision DILO:
- ✅ Should extract: VA, BVA, NVA, AS, PS, TR, AD, MW, TL, AV, BR
- ❌ Should NOT extract: SK, MK, CO, PR, RO, DO

### Process/Maintenance DILO:
- ✅ Should extract: VA, BVA, NVA, PR, RO, DO
- ❌ Should NOT extract: AS, PS, TR, AD, MW, TL, AV, BR, SK, MK, CO

## 🔧 Implementation Plan

1. Rewrite `findValueByLabel()` to use exact matching only
2. Add study type validation before extraction
3. Create separate extraction blocks for each study type
4. Add logging to show which fields are being extracted
5. Test with all three DILO types

## 🧪 Testing Steps

After implementing fix:

1. **Upload Sales DILO**:
   - Check logs: Should only see "Found AS:", "Found PS:", "Found SK:", etc.
   - Should NOT see: "Found TR:", "Found MW:", "Found PR:"
   - Third chart should show Sales categories

2. **Upload Process DILO**:
   - Check logs: Should only see "Found PR:", "Found RO:", "Found DO:"
   - Should NOT see: "Found AS:", "Found PS:", "Found SK:"
   - Third chart should show Process categories

3. **Upload Supervision DILO**:
   - Check logs: Should see "Found TR:", "Found AD:", "Found MW:"
   - Should NOT see: "Found SK:", "Found MK:", "Found PR:"
   - Third chart should show Supervision categories

## 🚨 Priority

This is HIGH PRIORITY as it affects data accuracy.

Current status: False data being extracted due to partial matching.

Estimated fix time: 30-45 minutes to rewrite extraction logic.
