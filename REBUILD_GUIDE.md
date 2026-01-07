# DILO Benchmarking - Rebuild Guide

## Current Status

This repository contains the base DILO Benchmarking Platform. Due to a sandbox reset, we need to rebuild the following features that were completed but lost:

## Features to Rebuild

### 1. ✅ Authentication System (Partial - files created)
- **Files Created**:
  - `src/auth.ts` - User validation and session management
  - `src/login-page.tsx` - Login UI with YCP branding
  - `public/static/ycp-renoir-logo.png` - Logo file

- **Still Needed**:
  - Complete `src/app-page.tsx` - Main application page with auth
  - Update `src/index.tsx` - Add authentication routes
  - Create `.dev.vars` - Environment variables

### 2. ❌ User Management (Admin Only)
- "Create User" button in top navigation (visible only to Administrators)
- Modal dialog for creating new users
- Backend API endpoint `/api/users/create`
- Role-based access control

### 3. ❌ AI-Powered DILO Import
- Spreadsheet-style table (25 columns matching Data Entry)
- Read totals from CHARTS sheet (not calculate from DILO)
- AI suggestions for Region, Country, Industry, Workstream
- Editable fields with dropdowns
- Yellow highlighting for AI-suggested fields
- Compare to Benchmarks button
- Append to Database button
- Per-row delete functionality

### 4. ❌ Branding Updates
- Remove "YCP Renoir" text from login and app pages (logo only)
- YCP color scheme (already applied to login page)
- Top navigation with user info

## Demo Accounts
```
admin / admin123 - Administrator
boss / boss123 - Senior Consultant (Keith Symondson)
consultant / consult123 - Consultant
```

## Implementation Notes

### AI Import - Key Technical Details

**Read from CHARTS sheet, NOT DILO sheet!**

The CHARTS sheet has pre-calculated totals:
- Cell H4-H10: AS, PS, TR, AD, MW, TL, AV
- Cell H13: Total Working
- Cell H14: Total Study  
- Cell C4-C5: VA, NVA
- Cell E4-E6: PR, RO, DO

Fallback: Parse CHARTS sheet as text looking for activity labels.

**AI Prompt Must Use Exact Filter Values:**
- Region: "South East Asia", "Europe", "Middle East", "Australasia", "Americas", "Africa", "South Asia", "China", "East Asia", "Central Asia"
- Industry: "Transportation and Logistics", "Financial Services", "Manufacturing", etc.
- Workstream: "Maintenance", "Operations", "Sales", "Customer Service", etc.

### File Structure for Complete Implementation

```
src/
  ├── auth.ts                 ✅ Created
  ├── login-page.tsx          ✅ Created  
  ├── app-page.tsx            ⚠️ Partial (needs completion)
  └── index.tsx               ❌ Needs auth routes

public/static/
  └── ycp-renoir-logo.png     ✅ Created
  └── app.js                  ❌ Needs AI Import rewrite

.dev.vars                     ❌ Needs creation
```

## Next Steps

1. **Complete app-page.tsx** - Main UI with tabs, user management modal, AI Import table
2. **Update index.tsx** - Add `/api/login`, `/api/logout`, `/api/users/create`, `/api/import/analyze` endpoints
3. **Update app.js** - Rewrite AI Import to read from CHARTS sheet
4. **Create .dev.vars** - Add `OPENAI_API_KEY` and `SESSION_SECRET`
5. **Build and test** - `npm run build && pm2 start ecosystem.config.cjs`
6. **Deploy to Cloudflare Pages** - Use wrangler

## Environment Variables

```.env
OPENAI_API_KEY=sk-...
SESSION_SECRET=your-session-secret
```

## GitHub Repository
https://github.com/RenoirGroup/DILOBenchmark2026.git

## Original Features (Working)
- ✅ Interactive filtering (Type, Region, Country, Industry, Workstream)
- ✅ Multiple chart types (Horizontal bars, pies, box-whisker)
- ✅ Work Category Analysis
- ✅ VA vs NVA Analysis  
- ✅ Process Studies
- ✅ Data Entry (25-column spreadsheet format)
- ✅ 2,171 observations loaded
- ✅ Sales DILO codes support

## Testing After Rebuild
1. Login at `/login` with demo accounts
2. Test "Create User" button (admin only)
3. Go to AI Import tab
4. Upload DILO Excel file
5. Verify numbers populate (VA, NVA, AS, PS, etc.)
6. Edit AI suggestions (yellow fields)
7. Click "Compare to Benchmarks"
8. Click "Append to Database"
