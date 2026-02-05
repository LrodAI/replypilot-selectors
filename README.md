# ReplyPilot Auto-Selector System

**Self-healing DOM selector config for the ReplyPilot Chrome extension.**

When X.com changes their DOM structure (which happens frequently), this system automatically detects and updates the selectors so ReplyPilot never breaks.

---

## How It Works

### 🔄 Automatic Updates (Daily)
1. **GitHub Actions** runs daily at midnight UTC
2. Visits x.com with Playwright
3. Tests all selector strategies from `selectors.json`
4. If any selector fails, tries fallback strategies
5. Updates `selectors.json` with working selectors
6. Auto-commits changes to this repo

### 🔌 Extension Auto-Fetch
1. ReplyPilot checks this repo once per day
2. Fetches latest `selectors.json`
3. Caches selectors locally (24h cache)
4. Falls back to built-in selectors if fetch fails

### 📊 Monitoring Dashboard
View automated checks and health status:  
**https://github.com/LrodAI/replypilot-selectors/actions**

---

## Selector Config Format

```json
{
  "version": "1.0.0",
  "lastUpdated": "2026-02-05T06:31:00Z",
  "selectors": {
    "tweet": ["primary-selector", "fallback-1", "fallback-2"],
    "tweetText": ["..."],
    ...
  },
  "health": {
    "lastCheck": "2026-02-05T06:30:00Z",
    "status": "healthy",
    "failingSelectors": []
  }
}
```

Each selector key contains an array of CSS selectors tried in order. First match wins.

---

## Manual Testing

### Test All Selectors
```bash
npm install
npm test
```

### Test Specific Selector
```bash
node test-selectors.js tweet
```

### Update Selector Manually
1. Edit `selectors.json`
2. Add new fallback strategy to the array
3. Commit and push
4. Extension will pick up changes within 24h (or on next browser restart)

---

## Adding New Selectors

1. Add to `selectors.json`:
```json
"newSelector": [
  "primary[data-testid=\"new\"]",
  "[data-testid=\"new\"]",
  "fallback.selector"
]
```

2. Update extension code to use:
```typescript
import { findElementWithFallback } from './selectors';
const { element } = findElementWithFallback('newSelector');
```

3. Add test case to monitoring script

---

## Emergency Procedures

### If All Selectors Fail
1. Check **Monitoring Dashboard** for failure details
2. Visit x.com manually and inspect current DOM
3. Update `selectors.json` with new working selectors
4. Push changes immediately
5. Extension will fetch updated config

### If GitHub Is Down
- Extension automatically falls back to built-in selectors
- No action needed - extension continues working

### Telegram Alerts
- Critical failures trigger alerts to Telegram (ID: 8424531898)
- Includes failure details and timestamp

---

## Architecture

```
GitHub Repo (Source of Truth)
    ↓
GitHub Actions (Daily Monitor)
    ↓
selectors.json (Auto-Updated)
    ↓
ReplyPilot Extension (Auto-Fetch)
    ↓
Chrome Storage (24h Cache)
    ↓
User Browser (Active Selectors)
```

**Cost:** $0/month (GitHub Actions free tier)  
**Reliability:** Self-healing, automatic fallbacks, zero manual intervention

---

## Files

- **selectors.json** - Active selector config (auto-updated)
- **.github/workflows/check-selectors.yml** - Monitoring automation
- **test-selectors.js** - Playwright test script
- **package.json** - Dependencies

---

## Maintenance

**Zero maintenance required** - system is fully automated.

Optional: Review GitHub Actions logs monthly to track X.com DOM change frequency.

---

**Last Updated:** Feb 5, 2026  
**Status:** ✅ Healthy  
**Version:** 1.0.0
