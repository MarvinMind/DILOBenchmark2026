# How to Add OpenAI API Key to Cloudflare Pages

## Problem
AI analysis is failing because `OPENAI_API_KEY` environment variable is not configured.

## Solution: Add Secret via Wrangler

### Option A: Via Wrangler CLI (if you have API token permissions)

```bash
cd /home/user/webapp
npx wrangler pages secret put OPENAI_API_KEY --project-name dilo-benchmarking-platform
# Paste your OpenAI API key when prompted
```

### Option B: Add to wrangler.jsonc for Development (NOT recommended for production)

Add to `wrangler.jsonc`:
```jsonc
{
  "name": "dilo-benchmarking-platform",
  // ... other config ...
  "vars": {
    "OPENAI_API_KEY": "your-openai-api-key-here"
  }
}
```

**⚠️ WARNING:** This exposes your API key in the codebase! Only use for testing.

### Option C: Use .dev.vars for Local Development

Create `/home/user/webapp/.dev.vars`:
```
OPENAI_API_KEY=sk-your-openai-api-key-here
```

This works for local development with `npm run dev`.

---

## Recommended Approach

**For now:** Use **Solution 1** (manual entry with smart dropdowns) since:
- The smart dropdowns we just added make bulk import fast
- "Apply to All" feature lets you set values once for all DILOs
- No API key configuration needed
- Works immediately

**Later:** Add OpenAI API key via Option A when you have time for AI auto-suggestions.

---

## What AI Analysis Provides

When OpenAI API key is configured, AI will:
- Auto-suggest **Region** based on filename/data
- Auto-suggest **Country** based on filename/data  
- Auto-suggest **Industry** based on workstream patterns
- Auto-suggest **Workstream** based on activity codes
- Show **confidence level** (High/Medium/Low)
- Provide **rationale** for suggestions

**Without AI:** You manually select from smart dropdowns (still fast with "Apply to All").

---

## Current Status

✅ **Excel parsing** - Working  
✅ **Data extraction** - Working  
✅ **Type detection** - Working  
✅ **Smart dropdowns** - Working  
✅ **Batch values** - Working  
✅ **Apply to All** - Working  
❌ **AI auto-suggestions** - Requires OPENAI_API_KEY

The platform is **fully functional** without AI - you just need to fill in 4 fields manually (which is fast with smart dropdowns).
