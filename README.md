# DILO Benchmarking Platform

## Project Overview

**Name**: DILO Benchmarking Platform  
**Goal**: Convert a Python/Streamlit benchmarking application to a lightweight, maintainable web platform using Hono and Cloudflare Pages  
**Original**: Python with Streamlit, pandas, plotly, holoviews  
**New Stack**: Hono + TypeScript + Chart.js + SheetJS (xlsx)

### Main Features

- ✅ **Excel Data Processing**: Upload and process DILO (Day In the Life Of) benchmark data from Excel files
- ✅ **Interactive Filtering**: Filter by Study Type, Region, Country, Industry, and Workstream
- ✅ **Multiple Visualization Types**: Horizontal bar charts, pie charts, box-and-whisker plots, scatter graphs, and histograms
- ✅ **Three Analysis Categories**:
  - Work Category Analysis (Active/Passive Supervision, Training, Administration, Manual Work, Travelling, Available)
  - VA vs NVA Analysis (Value-Added vs Non-Value-Added activities)
  - Process Studies (PR, RO, DO)
- ✅ **Client Data Comparison**: Upload client Excel files and compare against benchmarks and best practices
- ✅ **Template Download**: Generate Excel template for client data uploads
- ✅ **Responsive Design**: Mobile-friendly sidebar and chart layouts
- ✅ **Dark Mode Support**: Automatic theme switching based on system preferences

## URLs

- **Local Development**: http://localhost:3000
- **Sandbox Demo**: https://3000-iemdx7wfaa8qctj93xzzy-b237eb32.sandbox.novita.ai
- **Production**: (Will be set after Cloudflare Pages deployment)

## Recent Updates

### 2026-01-07: Client Naming & Box Plot Enhancements 📊

**Update 4: Client Name Prompt & Box Plot Individual Points**

Added client/project naming and enhanced box-and-whisker plots:
- **Client Name Prompt**: When clicking "Compare to Benchmarks" (in both Data Entry and AI Import), users are prompted to enter a client/project name
- **Dynamic Chart Titles**: Client name now appears in all chart titles instead of generic "Test File"
- **Box Plot Enhancement**: Individual client DILO observations now appear as red diamond markers overlaid on the benchmark box plots
- **Better Visualization**: Each client DILO point is visible, showing the distribution of individual observations (e.g., one person doing 6 hours of Active Supervision vs. others doing 20-30 minutes)
- **Hover Details**: Mouse over individual points to see specific values for that DILO observation

**Example Use Case**: Upload multiple DILOs for "Acme Corp", compare to benchmarks, and see:
- Box plots showing benchmark distribution (0-4 hours for Active Supervision)
- Red diamonds showing each individual Acme Corp DILO observation
- Average might be 1 hour, but clearly see outliers (one person at 6 hours, others at 0.3-0.5 hours)

### 2026-01-07: Data Entry & UI Fixes 📊

**Update 3: Data Entry Table - All 25 Columns**

Fixed Data Entry table to match the AI Import structure with all 25 columns:
- **New columns added**: FILE, DATE, INDUSTRY 2, PATH, BR (Breaks), WORK (calculated), STUDY (calculated)
- **Complete column list**: #, TYPE, FILE, REGION, COUNTRY, DATE, STREAM, INDUSTRY 1, INDUSTRY 2, PATH, VA, NVA, AS, PS, TR, AD, MW, TL, AV, BR, PR, RO, DO, WORK, STUDY, Actions
- Users can now enter complete DILO data manually with all metadata fields
- Date picker defaults to today's date for convenience

**Update 2: Sidebar Layout Fix**

Fixed missing sidebar container causing filters to appear on the right side:
- Added missing `<div class="sidebar">` opening tag and "Filters" header
- Sidebar now properly displays on the left side of the screen with all filter controls

**Update 1: AI Import Data Extraction Fix ⚡**

**Critical Bug Fix**: Fixed AI Import to correctly extract numeric values from Excel CHARTS sheet.

**Problem**: AI Import wasn't populating numeric columns (VA, NVA, AS, PS, TR, AD, MW, TL, AV, BR, PR, RO, DO, WORK, STUDY) - all values showed as zeros.

**Root Cause**: The CHARTS sheet has a row-based multi-column layout where different study types (SUPERVISION, SALES, etc.) are in separate column blocks side-by-side. The code was trying to read from fixed cells (H4, H5, etc.) which were undefined.

**Solution**: 
- Scan Row 10 to find which column block contains the study type
- Extract VALUE ADDED data from columns O-R (indices 14-17, rows 6-8):
  - VA at row 6, column 16
  - BVA at row 7, column 16  
  - NVA at row 8, column 16
- Extract study-specific codes from the correct column block (rows 13+):
  - Code column = studyColumnOffset + 1
  - Value column = studyColumnOffset + 2
- Calculate WORK and STUDY automatically:
  - WORK = sum of active codes (AS, PS, TR, AD, MW, TL for Supervision; AS, PS, SK, MK, AD, CO, TL for Sales)
  - STUDY = WORK + AV + BR

**Result**: AI Import now correctly displays all numeric values from the CHARTS sheet!

**Important Note**: AI Import requires OpenAI API configuration.

✅ **API Key Configured**: OpenAI API key is now set in `.dev.vars` and loaded by Wrangler dev server. The AI Import feature should now work to automatically suggest Region, Country, Industry, and Workstream values based on file analysis.

### 2026-01-06

### ✅ Major Improvements Completed

1. **Real Data Loading**: Now loads actual benchmark data from your Excel file (2,171 observations)
2. **Complete Filters**: All filters now populated with real data:
   - **10 Regions**: Africa, Australia NZ, China/HK, Europe, India, Middle East, North America, South America, South East Asia
   - **33 Countries**: From Argentina to United States
   - **30 Industries**: From Agriculture to Waste Management
   - **26 Workstreams**: Account Management to Wall to Wall
3. **Box and Whisker Plots**: Added using Plotly.js for all three analysis categories
4. **Sales DILO Codes**: Added specialized work categories for Sales DILO studies:
   - **AS**: Active Sales
   - **PS**: Passive Sales
   - **SK**: Product/Service Related
   - **MK**: Marketing & Merchandising
   - **AD**: Administration
   - **CO**: Collections & Payments
   - **TL**: Traveling
   - **AV**: Available
   - Charts automatically switch between Supervision codes (TR, MW) and Sales codes (SK, MK, CO) based on study type
5. **Spreadsheet-Style Data Entry**: New multi-row data entry interface:
   - Enter ALL DILOs at once in a spreadsheet-like table
   - Add/delete rows as needed
   - Dropdowns auto-populated with real filter options
   - Pending approval workflow: compare data to benchmarks BEFORE saving to database
   - Yellow info banner shows pending observations count
   - "Compare to Benchmarks" button to preview data in charts
   - "Save to Database" button to permanently add data (requires confirmation)
6. **Best Practice Integration**: Loads and displays real best practice data by industry/workstream

## Architecture

### Data Models

**Benchmark Data Structure**:
```javascript
{
  TYPE: 'Process' | 'Sales' | 'Supervision',
  REGION: 'Europe' | 'North America' | 'South East Asia',
  STREAM: 'Finance and Revenue' | 'HR' | 'IT' | 'Operations',
  COUNTRY: string,
  INDUSTRY: string,
  
  // Work Categories - Supervision/Process (hours)
  AS: number,  // Active Supervision
  PS: number,  // Passive Supervision
  TR: number,  // Training
  AD: number,  // Administration
  MW: number,  // Manual Work
  TL: number,  // Travelling
  AV: number,  // Available
  
  // Work Categories - Sales (hours)
  AS: number,  // Active Sales (reused code)
  PS: number,  // Passive Sales (reused code)
  SK: number,  // Product/Service Related
  MK: number,  // Marketing & Merchandising
  AD: number,  // Administration (reused code)
  CO: number,  // Collections & Payments
  TL: number,  // Traveling (reused code)
  AV: number,  // Available (reused code)
  
  // VA/NVA (percentages)
  VA: number,  // Value Add
  NVA: number, // Non-Value Add
  
  // Process Studies (percentages)
  PR: number,  // Productive
  RO: number,  // Ready/Other
  DO: number   // Delays/Other
}
```

### Storage Services

- **Currently**: In-memory sample data (100 records generated on page load)
- **Planned**: Cloudflare D1 database for persistent benchmark storage
- **Client Data**: Processed in-browser using SheetJS, not persisted (privacy-first approach)

### Data Flow

1. **Page Load**: Sample benchmark data generated client-side
2. **Filter Selection**: User selects filters in sidebar
3. **Apply Filters**: Data filtered in JavaScript, charts regenerated
4. **File Upload**: User uploads Excel file → SheetJS parses → validated → overlaid on charts
5. **Chart Rendering**: Chart.js creates interactive visualizations comparing benchmark, client, and best practice data

## User Guide

### Getting Started

1. **View Benchmarks**: The application loads with sample benchmark data across 100 observations
2. **Apply Filters**: Use the sidebar to filter by:
   - Study Type (Process, Sales, Supervision)
   - Region (Europe, North America, South East Asia)
   - Country (UK, USA, Singapore)
   - Industry (Financial Services, Healthcare)
   - Workstream (Finance, HR, IT, Operations)
3. **Switch Views**: Use the tabs to view:
   - Work Category Analysis
   - VA vs NVA Analysis
   - Process Studies

### Entering Client Data

#### Option 1: Spreadsheet-Style Entry (Recommended)

1. **Navigate to Data Entry Tab**: Click the "Data Entry" tab
2. **Add Rows**: Click "Add Row" button to add multiple observations
3. **Fill Data**: 
   - Select Type (Supervision/Sales/Process) - this determines which work categories to use
   - Choose Region, Country, Industry, and Workstream from dropdowns
   - Enter work category values:
     - For **Supervision**: AS, PS, TR, AD, MW, TL, AV
     - For **Sales**: AS, PS, SK, MK, AD, CO, TL, AV
     - For **Process**: Only PR, RO, DO (work categories not used)
   - Enter VA/NVA percentages
   - Enter Process Study values (if applicable)
4. **Compare First**: Click "Compare to Benchmarks" to preview your data in charts
   - Data is held in pending state (yellow info banner appears)
   - All charts update to show your client data vs benchmarks
   - Review and verify the data looks correct
5. **Save to Database**: Once satisfied, click "Save to Database"
   - Confirmation dialog appears
   - Data is permanently added to benchmark database
   - Pending data is cleared

#### Option 2: Excel Upload

1. **Download Template**: Click "Template" button in sidebar
2. **Fill Template**: Add your client's DILO data to the Excel file
   - Template includes examples for Supervision, Sales, and Process studies
   - Required Columns: TYPE, REGION, COUNTRY, INDUSTRY 1, STREAM
   - Work Categories: AS, PS, TR/SK, AD/MK, MW/CO, TL, AV (use appropriate codes for study type)
   - VA/NVA: VA, NVA
   - Process: PR, RO, DO
3. **Upload**: Click file input and select your filled template
4. **View Results**: Client data automatically overlays on all charts in red

### Understanding the Charts

**Horizontal Bar Charts**:
- Show percentage distribution of time across categories
- Benchmark (top), Client (middle), Best Practice (bottom)
- Compare percentages to identify gaps

**Pie Charts**:
- Visual breakdown of time allocation
- Side-by-side comparison: Benchmark | Client | Best Practice

**Box and Whisker Plots**:
- Show data distribution and variability
- Red dots = individual client observations
- Identify outliers and systemic vs individual performance

**Scatter Graphs**:
- Plot individual data points across categories
- Blue = benchmark, Red = client data

**Histograms**:
- Frequency distribution of values
- Compare client distribution against benchmark patterns

### Interpretation Guidelines

**Good Performance (Supervisors/Sales)**:
- High Active Supervision (AS) or Active Selling time
- Low Administration (AD) and Available (AV) time
- High VA (Value-Added) percentage
- High PR (Productive) in Process Studies

**Weak Performance Indicators**:
- Too much Passive Supervision (PS) vs Active (AS)
- High Administration (AD), Manual Work (MW), or Available (AV)
- Low VA percentage, high NVA
- High DO (Delays/Other) in Process Studies

## Development

### Tech Stack

- **Backend**: Hono (lightweight web framework)
- **Runtime**: Cloudflare Workers
- **Frontend**: Vanilla JavaScript (no framework)
- **Charts**: Chart.js 4.4.0
- **Excel Processing**: SheetJS (xlsx) 0.18.5
- **Styling**: TailwindCSS (CDN)
- **Icons**: FontAwesome 6.4.0 (CDN)

### Local Setup

```bash
# Install dependencies
npm install

# Build project
npm run build

# Start development server (sandbox)
npm run dev:sandbox

# Or use PM2 (recommended)
pm2 start ecosystem.config.cjs

# Test
curl http://localhost:3000
```

### Project Structure

```
webapp/
├── src/
│   └── index.tsx          # Hono backend with HTML rendering
├── public/
│   └── static/
│       └── app.js         # Frontend JavaScript (charts, Excel processing)
├── dist/                  # Build output
│   ├── _worker.js         # Compiled Cloudflare Worker
│   └── _routes.json       # Routing configuration
├── ecosystem.config.cjs   # PM2 configuration
├── wrangler.jsonc         # Cloudflare configuration
└── package.json
```

## Deployment

### Status

- ✅ **Development**: Running on sandbox
- ⏳ **Production**: Ready to deploy to Cloudflare Pages

### Deployment Commands

```bash
# Clean build
npm run build

# Deploy to Cloudflare Pages
npm run deploy:prod

# Required: Set up Cloudflare API key first
# Call setup_cloudflare_api_key tool
# Then verify: npx wrangler whoami
```

### Next Steps for Production

1. **Cloudflare Setup**:
   - Set up Cloudflare API key
   - Create Pages project: `npx wrangler pages project create webapp`
   - Deploy: `npm run deploy:prod`

2. **Database Migration** (Optional):
   - Create D1 database: `npx wrangler d1 create webapp-benchmarks`
   - Create migrations for benchmark data schema
   - Update wrangler.jsonc with D1 binding
   - Migrate sample data to D1

3. **Authentication** (Optional):
   - Implement proper login system
   - Add session management
   - Protect sensitive routes

4. **AI Analysis** (Optional):
   - Add OpenAI API integration
   - Store API key as Cloudflare secret
   - Implement analysis endpoint

## Features Implemented vs Original

### ✅ Completed Features

- [x] **Real data loading** from Excel (2,171 benchmark records)
- [x] Excel file upload and parsing for client data
- [x] **Complete data filtering** with all real options:
  - 3 Study Types, 10 Regions, 33 Countries, 30 Industries, 26 Workstreams
- [x] **Sales DILO codes**: AS, PS, SK, MK, AD, CO, TL, AV (automatically used when Sales study type selected)
- [x] **Supervision DILO codes**: AS, PS, TR, AD, MW, TL, AV (used for Supervision and Process studies)
- [x] Work Category Analysis with dynamic code switching based on study type
- [x] VA vs NVA Analysis
- [x] Process Studies Analysis (PR, RO, DO)
- [x] Horizontal bar charts (stacked)
- [x] Pie charts
- [x] **Box and Whisker plots** using Plotly.js
- [x] Client data overlay on all charts
- [x] Template download with examples for all study types
- [x] **Best practice comparison** (real BP data by industry/workstream)
- [x] **Spreadsheet-style multi-row data entry** with pending approval workflow
- [x] **Pending data comparison**: Review client data in charts before saving to database
- [x] Responsive sidebar layout
- [x] Dark mode support

### ⏳ Features Not Yet Implemented

- [ ] Scatter graphs (can be added with Chart.js scatter type)
- [ ] Histogram overlays (requires custom implementation)
- [ ] Authentication system (simplified to focus on core functionality)
- [ ] AI-driven commentary (requires OpenAI API key and backend integration)
- [ ] Persistent data storage with D1 database (currently loads from JSON files)
- [ ] "Add to Benchmarks" functionality (requires D1 database setup)
- [ ] Multiple pages/navigation (OBS Benchmark, Digital Maturity Survey)

### 🔄 Differences from Original

1. ~~**Sample Data**: Uses generated sample data instead of loading from `dilo_data.xlsx`~~ ✅ NOW USES REAL DATA (2,171 records)
2. ~~**Best Practice Data**: Hardcoded instead of loaded from Excel "BP" sheet~~  ✅ NOW LOADS REAL BP DATA
3. **Authentication**: Removed to simplify initial deployment (can be added later)
4. **Charting Library**: Uses both Chart.js AND Plotly.js (Plotly for box-whisker plots)
5. **Processing Location**: Client-side processing instead of server-side (better for Cloudflare Workers)
6. **Data Storage**: JSON files loaded on startup instead of D1 database (can migrate to D1 later)

## Recommended Next Steps

1. **Add Real Data**:
   - Create D1 database migration
   - Import actual benchmark data from Excel files
   - Update API endpoints to query from D1

2. **Enhance Charts**:
   - Implement box-and-whisker plots using Plotly.js
   - Add scatter and histogram views
   - Make charts more interactive (drill-down, zoom)

3. **Add Authentication**:
   - Implement login system
   - Add user roles (admin, viewer)
   - Protect data upload and modification

4. **Integrate AI**:
   - Add OpenAI API key as Cloudflare secret
   - Create backend endpoint for AI analysis
   - Generate contextual insights based on current view and filters

5. **Add Other Modules**:
   - OBS Benchmark page
   - Digital Maturity Survey page
   - Navigation system between modules

6. **Performance Optimization**:
   - Add caching for benchmark data
   - Optimize chart rendering
   - Add loading states and progress indicators

## License

Renoir Benchmarking Platform  
Copyright © 2025 Keith Symondson and the Renoir Group

This software and data is proprietary and confidential. Unauthorized copying of this file, via any medium, is strictly prohibited. All rights reserved. For internal use within the company only.

## Last Updated

2026-01-08

---

**Note**: This is a conversion from Python/Streamlit to a modern web stack. The core functionality has been replicated with improved maintainability, lighter weight, and better scalability on Cloudflare's edge network.
