# DILO Excel Import Strategy

## Analysis of Uploaded File: "20250922 - DILO - Hanger 1- HD.xlsx"

### File Structure

The Excel workbook contains **5 sheets**:

1. **DILO** - Raw time observations (158 rows of data)
2. **CHARTS** - Summary calculations and aggregations
3. **CODES** - Lookup tables for study types, codes, and classifications
4. **INSTRUCTIONS** - Guidelines for completing DILOs
5. **FILTER** - Additional lookup data

### Key Data in DILO Sheet

**Structure** (Rows 6-7 are headers, data starts at Row 8):

| Column | Field | Description | Example |
|--------|-------|-------------|---------|
| B | HOUR | Time of observation | 07:30:00 |
| C | TOTAL | Duration (calculated) | 00:07:00 |
| D | VALUE | VA/BVA/NVA classification | BVA |
| E | TYPE | Activity code | AD, AS, PS, TL, AV, etc. |
| F | CODE | Detailed sub-code | AD10, AS9, TL1, etc. |
| G | DESCRIPTION | Activity description | "Checking emails" |
| H | ACTIVITIES | Additional observations | (often empty) |
| I | COMMENTS | Comments | (often empty) |

**Metadata** (found in rows 3-5):
- Row 3, Column H: Date
- Row 4, Column H: Conducted by
- Row 5, Column H: Area
- Row 1, Column I: Study Type (SUPERVISION)

### CODES Sheet - Critical Reference Data

Contains lookup tables for:
- **Study Types**: Production, Maintenance, Supervision, Planning, Sales
- **Value Classifications**: VA, BVA, NVA
- **Activity Codes**: AS, PS, TR, AD, MW, TL, AV, etc.
- **Detailed Sub-codes**: AS9, PS4, TL1, AD10, etc.
- **Color coding** for visualizations

### What We Need to Extract

For your benchmark database, we need:

```javascript
{
  TYPE: 'Supervision' | 'Sales' | 'Process',
  REGION: string,          // NOT in file - needs inference or manual entry
  COUNTRY: string,         // NOT in file - needs inference or manual entry  
  'INDUSTRY 1': string,    // NOT in file - needs inference or manual entry
  STREAM: string,          // NOT in file - could map from "Function Observed"
  
  // Work Categories (hours) - CALCULATED from DILO sheet
  AS: number,  // Sum of durations where TYPE='AS'
  PS: number,  // Sum of durations where TYPE='PS'
  TR: number,  // Sum of durations where TYPE='TR'
  AD: number,  // Sum of durations where TYPE='AD'
  MW: number,  // Sum of durations where TYPE='MW'
  TL: number,  // Sum of durations where TYPE='TL'
  AV: number,  // Sum of durations where TYPE='AV'
  
  // Sales-specific codes (if TYPE=Sales)
  SK: number,  // Product/Service Related
  MK: number,  // Marketing & Merchandising
  CO: number,  // Collections & Payments
  
  // VA/NVA (percentages or hours) - CALCULATED
  VA: number,   // Sum of durations where VALUE='VA'
  NVA: number,  // Sum of durations where VALUE='NVA'
  BVA: number,  // Sum of durations where VALUE='BVA'
  
  // Process Studies (if applicable)
  PR: number,  // Productive
  RO: number,  // Ready/Other
  DO: number   // Delays/Other
}
```

## Recommended Import Approach

### Option 1: Rule-Based Extraction (Faster, No AI Required)

**Pros**: Fast, deterministic, no API costs
**Cons**: Requires metadata fields to be filled manually

**Steps**:
1. Parse Excel file with ExcelJS
2. Extract metadata from fixed cells (Date, Area, Study Type)
3. Parse DILO sheet data rows
4. Calculate aggregations (sum durations by TYPE code)
5. Calculate VA/NVA percentages
6. **Prompt user** for missing fields (Region, Country, Industry, Workstream)
7. Save to database

**Implementation**: Pure Node.js with ExcelJS

---

### Option 2: AI-Assisted Extraction (Recommended)

**Pros**: Can infer missing metadata from context clues
**Cons**: Slower, requires OpenAI API key, costs per file

**Steps**:
1. Parse Excel with ExcelJS (structured data)
2. Extract text from filename, Area field, Activity descriptions
3. **Use AI to infer**:
   - Region (from area/filename clues)
   - Country (from area/filename clues)
   - Industry (from activity descriptions, area name)
   - Workstream (from function/activities)
4. Calculate aggregations
5. Present AI-inferred data to user for **verification/correction**
6. Save to database

**Example AI Prompt**:
```
Given this DILO observation file:
- Filename: "20250922 - DILO - Hanger 1- HD.xlsx"
- Area: "Hanger 1"
- Study Type: "Supervision"
- Sample Activities: "Observing work", "Verifying quality", "Providing instructions", "Planning for next shift"

Please infer:
1. Region (Africa, Europe, North America, South America, Asia, etc.)
2. Country
3. Industry (Aviation-Aerospace, Manufacturing, Transportation, etc.)
4. Workstream (Operations, Maintenance, Production, etc.)

Provide your best estimates with confidence levels.
```

---

### Option 3: Hybrid Approach (Best Balance) ⭐

**Pros**: Fast, low cost, high accuracy
**Cons**: Some manual validation needed

**Steps**:
1. **Rule-based extraction** for structured data
2. **Simple NLP/pattern matching** for common clues:
   - "Hanger" → likely Aviation/Aerospace
   - Country codes in filename
   - Common industry keywords in activities
3. **AI fallback** only for ambiguous cases
4. **User validation interface** before saving

**User Experience**:
```
📊 Extracted from: 20250922 - DILO - Hanger 1- HD.xlsx

✅ Automatically Detected:
- Study Type: Supervision
- Date: 2025-09-22
- Duration: 8.25 hours
- Observations: 65

⚠️ Please Verify/Complete:
- Region: [Dropdown] → (AI suggestion: "Europe" 75% confidence)
- Country: [Dropdown] → (AI suggestion: "United Kingdom" 60% confidence)
- Industry: [Dropdown] → (AI suggestion: "Aviation-Aerospace" 90% confidence)
- Workstream: [Dropdown] → (AI suggestion: "Maintenance" 80% confidence)

📈 Calculated Aggregations:
- AS (Active Supervision): 0.98 hours (11.9%)
- PS (Passive Supervision): 1.13 hours (13.7%)
- AD (Administration): 2.10 hours (25.5%)
- TL (Traveling): 0.72 hours (8.7%)
- AV (Available): 3.12 hours (37.8%)
- TR (Training): 0 hours
- MW (Manual Work): 0 hours

VA/NVA:
- VA: 28.7%
- BVA: 17.4%
- NVA: 53.9%

[Save to Database] [Edit Details] [Cancel]
```

## Implementation Plan

### Phase 1: Basic Excel Parser (Week 1)

1. Create `/api/import/parse` endpoint
2. Accept Excel file upload
3. Extract structured data:
   - Study type, date, metadata
   - Time observations
   - Calculate aggregations
4. Return JSON for review

### Phase 2: AI Inference (Week 2)

1. Integrate OpenAI API
2. Create inference prompt template
3. Add confidence scoring
4. Implement fallback logic

### Phase 3: User Interface (Week 3)

1. Add "Import DILO" tab to existing app
2. File upload with drag-drop
3. Show extracted data + AI suggestions
4. Validation form with dropdowns
5. Batch import capability
6. Progress tracking for multiple files

### Phase 4: Database Integration (Week 4)

1. Save validated data to Cloudflare D1
2. Add to existing benchmark dataset
3. Update charts automatically
4. Export functionality

## Cost Estimation

**OpenAI API Costs**:
- GPT-4o-mini: ~$0.15 per 1M input tokens, ~$0.60 per 1M output tokens
- Average DILO file: ~2,000 tokens input, ~200 tokens output
- Cost per file: ~$0.0005 (less than a penny)
- 1,000 files: ~$0.50

**Time Savings**:
- Manual entry: ~15 minutes per DILO
- AI-assisted import: ~2 minutes per DILO (90% faster)
- 1,000 DILOs: 250 hours → 33 hours (saves 217 hours)

## Next Steps

1. **Confirm approach**: Which option do you prefer? (I recommend Option 3: Hybrid)
2. **OpenAI API access**: Do you have an OpenAI API key, or would you like me to help set one up?
3. **Priority features**: What's most important?
   - Speed (process files quickly)
   - Accuracy (high-quality inferences)
   - Batch processing (handle 100s of files at once)
   - Cost (minimize API usage)

## Sample Code Structure

```javascript
// /api/import/parse endpoint
async function parseDILOFile(file) {
  const workbook = await ExcelJS.read(file);
  const diloSheet = workbook.getSheet('DILO');
  const codesSheet = workbook.getSheet('CODES');
  
  // Extract metadata
  const metadata = {
    studyType: diloSheet.getCell('I2').value,
    date: diloSheet.getCell('H3').value,
    conductedBy: diloSheet.getCell('H4').value,
    area: diloSheet.getCell('H5').value
  };
  
  // Extract observations (rows 8+)
  const observations = [];
  for (let row = 8; row <= diloSheet.actualRowCount; row++) {
    observations.push({
      time: diloSheet.getCell(`B${row}`).value,
      duration: diloSheet.getCell(`C${row}`).value,
      value: diloSheet.getCell(`D${row}`).value,
      type: diloSheet.getCell(`E${row}`).value,
      code: diloSheet.getCell(`F${row}`).value,
      description: diloSheet.getCell(`G${row}`).value
    });
  }
  
  // Calculate aggregations
  const aggregations = calculateAggregations(observations);
  
  // Infer missing metadata
  const inferred = await inferMetadata(metadata, observations);
  
  return {
    metadata,
    observations,
    aggregations,
    inferred
  };
}
```

Would you like me to proceed with implementing the import tool?
