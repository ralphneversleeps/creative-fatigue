# 🔥 Creative Fatigue Detection

**Know when your ads are dying before they cost you money.**

A lightweight, zero-dependency creative fatigue scoring engine for Meta Ads. Pulls 14-day time series data, calculates a weighted fatigue score (0-100) across 4 signals, and generates beautiful HTML reports + Telegram alerts.

## How It Works

```
Meta API → 14-day daily metrics → 4-signal fatigue scoring → Classification → Report + Alerts
```

### Fatigue Signals (Weighted Score)

| Signal | Weight | What It Measures |
|--------|--------|-----------------|
| **Frequency Trend** | 25% | Are people seeing this ad too much? |
| **CTR Decline** | 30% | Are people stopping clicking? |
| **CPC Increase** | 20% | Is it costing more per click? |
| **ROAS Decline** | 25% | Is the return dropping? |

### Classification

| Score | Status | Action |
|-------|--------|--------|
| 🟢 0-30 | Healthy | Monitor |
| 🟡 31-60 | Early Fatigue | Watch closely |
| 🔴 61-80 | Fatiguing | Act within 48h |
| ⚫ 81-100 | Dead | Pause immediately |

## Quick Start

```bash
npm install

# Run analysis
META_ACCESS_TOKEN=your_token \
META_AD_ACCOUNT_ID=act_your_id \
ACCOUNT_NAME="Your Brand" \
node src/index.js
```

## Output

Reports are saved to `output/`:
- `fatigue-report-YYYY-MM-DD.html` — Full visual report (Tailwind CSS)
- `fatigue-report-latest.html` — Always the most recent run
- `alerts-YYYY-MM-DD.txt` — Telegram-formatted alerts for 🔴/⚫ ads
- `summary-YYYY-MM-DD.txt` — Quick summary for messaging
- `fatigue-data-YYYY-MM-DD.json` — Raw analysis data

## Project Structure

```
src/
├── index.js          # Main orchestrator
├── meta-api.js       # Meta Marketing API data fetcher
├── scoring-engine.js # 4-signal fatigue scoring
├── report-html.js    # HTML report generator (Tailwind CSS)
└── alerts.js         # Telegram alert formatter
```

## Architecture

The system uses account-level insights API calls (not per-ad) for performance — a single paginated call fetches daily breakdowns for all ads simultaneously.

## License

MIT
