/**
 * Creative Fatigue Report — Ultra-Premium HTML
 * Stripe × Linear × Vercel aesthetic
 * Battery gauges, smooth SVG sparklines, patient-chart cards
 */

export function generateHtmlReport(analyzedAds, accountName = 'SWIFF') {
  const now = new Date().toLocaleString('en-AU', { timeZone: 'Australia/Sydney' });
  
  const statusCounts = {
    healthy: analyzedAds.filter(a => a.status === 'healthy').length,
    early_fatigue: analyzedAds.filter(a => a.status === 'early_fatigue').length,
    fatiguing: analyzedAds.filter(a => a.status === 'fatiguing').length,
    dead: analyzedAds.filter(a => a.status === 'dead').length,
    insufficient_data: analyzedAds.filter(a => a.status === 'insufficient_data').length,
  };

  const totalSpend = analyzedAds.reduce((s, a) => s + parseFloat(a.summary?.totalSpend || 0), 0);
  const atRiskSpend = analyzedAds
    .filter(a => a.fatigueScore > 60)
    .reduce((s, a) => s + parseFloat(a.summary?.avgDailySpend || 0), 0);
  const totalAds = analyzedAds.length;
  const avgFatigue = analyzedAds.filter(a => a.status !== 'insufficient_data').length > 0
    ? Math.round(analyzedAds.filter(a => a.status !== 'insufficient_data').reduce((s, a) => s + a.fatigueScore, 0) / analyzedAds.filter(a => a.status !== 'insufficient_data').length)
    : 0;

  const adCards = analyzedAds.map(ad => generateAdCard(ad)).join('\n');

  // Fleet health summary for the donut
  const fleetHealth = avgFatigue <= 30 ? { label: 'Healthy', color: '#10b981' }
    : avgFatigue <= 60 ? { label: 'Monitor', color: '#f59e0b' }
    : { label: 'Critical', color: '#f43f5e' };

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Creative Fatigue Report — ${escHtml(accountName)}</title>
  <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800;900&display=swap" rel="stylesheet">
  <style>
    /* ============================================
       DESIGN SYSTEM — Creative Fatigue by Ralph AI
       ============================================ */
    :root {
      --indigo: #6366f1;
      --indigo-dark: #4f46e5;
      --violet: #7c3aed;
      --emerald: #10b981;
      --amber: #f59e0b;
      --rose: #f43f5e;
      --sky: #0ea5e9;
      
      --slate-50: #f8fafc;
      --slate-100: #f1f5f9;
      --slate-200: #e2e8f0;
      --slate-300: #cbd5e1;
      --slate-400: #94a3b8;
      --slate-500: #64748b;
      --slate-600: #475569;
      --slate-700: #334155;
      --slate-800: #1e293b;
      --slate-900: #0f172a;
      --slate-950: #020617;
      
      --bg-primary: #fafbfc;
      --bg-card: rgba(255,255,255,0.85);
      --border-subtle: rgba(226, 232, 240, 0.8);
      
      --radius-sm: 8px;
      --radius-md: 12px;
      --radius-lg: 16px;
      --radius-xl: 20px;
      
      --shadow-sm: 0 1px 3px rgba(0,0,0,0.04);
      --shadow-md: 0 4px 16px rgba(0,0,0,0.06);
      --shadow-lg: 0 8px 30px rgba(0,0,0,0.08);
    }
    
    * { margin: 0; padding: 0; box-sizing: border-box; }
    
    body {
      font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
      background: var(--bg-primary);
      color: var(--slate-800);
      line-height: 1.6;
      -webkit-font-smoothing: antialiased;
      -moz-osx-font-smoothing: grayscale;
    }
    
    @media print {
      body { -webkit-print-color-adjust: exact !important; print-color-adjust: exact !important; background: #fff; }
      section { break-inside: avoid; }
    }
    @page { margin: 12mm 8mm; size: A4; }
    
    .container { max-width: 960px; margin: 0 auto; padding: 40px 28px; }
    
    /* ---- Hero Header ---- */
    .hero {
      position: relative; overflow: hidden;
      background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 35%, #312e81 65%, #4338ca 100%);
      border-radius: var(--radius-xl); padding: 44px 48px; color: #fff;
      box-shadow: 0 20px 60px rgba(15, 23, 42, 0.4), 0 0 40px rgba(99, 102, 241, 0.12);
      margin-bottom: 36px;
    }
    .hero::before {
      content: ''; position: absolute; inset: 0;
      background-image: 
        radial-gradient(circle at 15% 50%, rgba(244, 63, 94, 0.1) 0%, transparent 50%),
        radial-gradient(circle at 85% 30%, rgba(124, 58, 237, 0.12) 0%, transparent 50%),
        radial-gradient(circle at 50% 80%, rgba(245, 158, 11, 0.06) 0%, transparent 50%);
    }
    .hero::after {
      content: ''; position: absolute; inset: 0;
      background-image: 
        linear-gradient(rgba(255,255,255,0.025) 1px, transparent 1px),
        linear-gradient(90deg, rgba(255,255,255,0.025) 1px, transparent 1px);
      background-size: 40px 40px;
    }
    .hero-content { position: relative; z-index: 1; }
    .hero-top { display: flex; justify-content: space-between; align-items: flex-start; }
    .hero-icon {
      width: 48px; height: 48px; border-radius: 14px;
      background: linear-gradient(135deg, #f97316, #ef4444);
      display: flex; align-items: center; justify-content: center;
      font-size: 24px; box-shadow: 0 4px 16px rgba(239, 68, 68, 0.3);
      margin-bottom: 16px;
    }
    .hero-title { font-size: 32px; font-weight: 900; letter-spacing: -1.2px; margin-bottom: 6px; }
    .hero-subtitle { font-size: 14px; color: rgba(255,255,255,0.5); }
    .hero-stat-box {
      text-align: center; padding: 16px 24px;
      background: rgba(255,255,255,0.06); backdrop-filter: blur(12px);
      border: 1px solid rgba(255,255,255,0.08); border-radius: var(--radius-md);
    }
    .hero-stat-value { font-size: 42px; font-weight: 900; letter-spacing: -2px; line-height: 1; }
    .hero-stat-label { font-size: 11px; color: rgba(255,255,255,0.45); text-transform: uppercase; letter-spacing: 2px; margin-top: 6px; }
    .hero-footer {
      border-top: 1px solid rgba(255,255,255,0.08); padding-top: 18px; margin-top: 28px;
      display: flex; justify-content: space-between; align-items: center;
    }
    .hero-generated { font-size: 12px; color: rgba(255,255,255,0.35); }
    .hero-badge {
      display: inline-flex; align-items: center; gap: 8px;
      background: rgba(255,255,255,0.08); backdrop-filter: blur(12px);
      border: 1px solid rgba(255,255,255,0.1); border-radius: 100px;
      padding: 6px 16px 6px 10px; font-size: 13px; font-weight: 600;
      color: rgba(255,255,255,0.85);
    }
    .badge-dot {
      width: 8px; height: 8px; border-radius: 50%;
      background: #10b981; box-shadow: 0 0 8px rgba(16, 185, 129, 0.5);
      animation: pulse 2s infinite;
    }
    @keyframes pulse {
      0%, 100% { box-shadow: 0 0 8px rgba(16, 185, 129, 0.4); }
      50% { box-shadow: 0 0 16px rgba(16, 185, 129, 0.7); }
    }
    
    /* ---- Summary Stats Grid ---- */
    .stats-grid {
      display: grid; grid-template-columns: repeat(6, 1fr); gap: 14px; margin-bottom: 36px;
    }
    .stat-card {
      background: var(--bg-card); backdrop-filter: blur(12px);
      border: 1px solid var(--border-subtle); border-radius: var(--radius-md);
      padding: 20px; box-shadow: var(--shadow-sm);
      transition: all 0.2s ease;
    }
    .stat-card:hover { box-shadow: var(--shadow-md); transform: translateY(-1px); }
    .stat-value { font-size: 28px; font-weight: 800; letter-spacing: -1px; line-height: 1; }
    .stat-label { font-size: 11px; color: var(--slate-400); margin-top: 8px; display: flex; align-items: center; gap: 6px; }
    .stat-dot { width: 8px; height: 8px; border-radius: 50%; }
    .stat-alert { border-color: rgba(244, 63, 94, 0.3); }
    
    /* ---- Section Title ---- */
    .section-title {
      font-size: 18px; font-weight: 700; color: var(--slate-900);
      margin-bottom: 20px; display: flex; align-items: center; gap: 12px;
      letter-spacing: -0.3px;
    }
    .section-bar {
      width: 4px; height: 22px; border-radius: 4px; display: inline-block;
      background: linear-gradient(180deg, var(--indigo), var(--violet));
    }
    
    /* ---- Ad Card (Patient Chart) ---- */
    .ad-card {
      background: var(--bg-card); backdrop-filter: blur(12px);
      border: 1px solid var(--border-subtle); border-radius: var(--radius-lg);
      padding: 28px 32px; margin-bottom: 20px;
      box-shadow: var(--shadow-sm); transition: all 0.2s ease;
      position: relative; overflow: hidden;
    }
    .ad-card:hover { box-shadow: var(--shadow-md); }
    .ad-card-fatiguing { border-color: rgba(244, 63, 94, 0.25); }
    .ad-card-fatiguing::before {
      content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px;
      background: linear-gradient(90deg, var(--rose), #fb7185);
    }
    .ad-card-early::before {
      content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px;
      background: linear-gradient(90deg, var(--amber), #fbbf24);
    }
    .ad-card-healthy::before {
      content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px;
      background: linear-gradient(90deg, var(--emerald), #34d399);
    }
    .ad-card-dead { border-color: rgba(244, 63, 94, 0.35); opacity: 0.85; }
    .ad-card-dead::before {
      content: ''; position: absolute; top: 0; left: 0; right: 0; height: 3px;
      background: linear-gradient(90deg, #64748b, #334155);
    }
    .ad-card-nodata { opacity: 0.5; }
    
    .ad-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
    .ad-info { flex: 1; min-width: 0; }
    .ad-name-row { display: flex; align-items: center; gap: 10px; margin-bottom: 6px; }
    .ad-status-icon { font-size: 20px; }
    .ad-name { font-size: 16px; font-weight: 700; color: var(--slate-900); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
    .ad-meta { display: flex; flex-wrap: wrap; gap: 8px; font-size: 12px; color: var(--slate-400); }
    .ad-meta-divider { color: var(--slate-300); }
    .ad-delivery-active { color: var(--emerald); font-weight: 600; }
    .ad-delivery-paused { color: var(--slate-400); }
    
    .score-badge {
      padding: 10px 18px; border-radius: var(--radius-md); text-align: center;
      min-width: 72px; margin-left: 16px; flex-shrink: 0;
    }
    .score-badge-healthy { background: rgba(16, 185, 129, 0.08); }
    .score-badge-early { background: rgba(245, 158, 11, 0.08); }
    .score-badge-fatiguing { background: rgba(244, 63, 94, 0.08); }
    .score-badge-dead { background: var(--slate-100); }
    .score-value { font-size: 28px; font-weight: 900; letter-spacing: -1px; line-height: 1; }
    .score-value-healthy { color: var(--emerald); }
    .score-value-early { color: var(--amber); }
    .score-value-fatiguing { color: var(--rose); }
    .score-value-dead { color: var(--slate-500); }
    .score-label { font-size: 9px; font-weight: 700; text-transform: uppercase; letter-spacing: 1px; margin-top: 4px; opacity: 0.7; }
    
    /* ---- Battery Gauge ---- */
    .battery-container { margin-bottom: 24px; }
    .battery-labels { display: flex; justify-content: space-between; margin-bottom: 6px; font-size: 10px; font-weight: 600; color: var(--slate-400); text-transform: uppercase; letter-spacing: 1px; }
    .battery {
      position: relative; height: 12px; border-radius: 6px; overflow: hidden;
      background: var(--slate-100); border: 1px solid var(--slate-200);
    }
    .battery-fill {
      position: absolute; top: 0; left: 0; height: 100%; border-radius: 6px;
      transition: width 0.6s ease-out;
    }
    .battery-gradient-healthy { background: linear-gradient(90deg, #10b981, #34d399); }
    .battery-gradient-early { background: linear-gradient(90deg, #10b981, #f59e0b); }
    .battery-gradient-fatiguing { background: linear-gradient(90deg, #10b981, #f59e0b, #f43f5e); }
    .battery-gradient-dead { background: linear-gradient(90deg, #10b981, #f59e0b, #f43f5e, #64748b); }
    .battery-marker {
      position: absolute; top: -2px; width: 4px; height: 16px;
      background: var(--slate-900); border-radius: 2px;
      box-shadow: 0 0 4px rgba(0,0,0,0.3); transform: translateX(-50%);
      z-index: 2;
    }
    .battery-zone {
      position: absolute; top: 0; height: 100%; opacity: 0.05;
    }
    
    /* ---- Metrics Grid ---- */
    .metrics-grid { display: grid; grid-template-columns: repeat(6, 1fr); gap: 12px; margin-bottom: 20px; }
    .metric-box {
      background: var(--slate-50); border: 1px solid var(--slate-100);
      border-radius: var(--radius-sm); padding: 14px 16px;
    }
    .metric-label { font-size: 10px; font-weight: 700; color: var(--slate-400); text-transform: uppercase; letter-spacing: 0.8px; }
    .metric-value { font-size: 15px; font-weight: 700; color: var(--slate-800); margin-top: 4px; letter-spacing: -0.3px; }
    .metric-sparkline { margin-top: 6px; }
    
    /* ---- Signal Bars ---- */
    .signals-grid { display: grid; grid-template-columns: repeat(4, 1fr); gap: 12px; margin-bottom: 20px; }
    .signal-box {
      background: var(--slate-50); border: 1px solid var(--slate-100);
      border-radius: var(--radius-sm); padding: 12px 14px;
    }
    .signal-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 8px; }
    .signal-name { font-size: 10px; font-weight: 600; color: var(--slate-400); text-transform: uppercase; letter-spacing: 0.5px; }
    .signal-score { font-size: 11px; font-weight: 700; font-family: 'Inter', monospace; }
    .signal-score-good { color: var(--emerald); }
    .signal-score-warn { color: var(--amber); }
    .signal-score-bad { color: var(--rose); }
    .signal-track { height: 6px; border-radius: 3px; background: var(--slate-200); overflow: hidden; }
    .signal-fill { height: 100%; border-radius: 3px; transition: width 0.4s ease; }
    .signal-detail { font-size: 10px; color: var(--slate-400); margin-top: 6px; }
    
    /* ---- Recommendation ---- */
    .recommendation {
      background: var(--slate-50); border-radius: var(--radius-sm);
      padding: 14px 18px; border-left: 3px solid var(--amber);
    }
    .recommendation-danger { border-left-color: var(--rose); }
    .recommendation-label { font-size: 10px; font-weight: 700; color: var(--slate-400); text-transform: uppercase; letter-spacing: 1px; margin-bottom: 6px; display: flex; align-items: center; gap: 6px; }
    .recommendation-text { font-size: 12px; color: var(--slate-600); line-height: 1.7; white-space: pre-line; }
    
    /* ---- Fleet Health Ring ---- */
    .fleet-section { margin-bottom: 36px; }
    .fleet-grid { display: grid; grid-template-columns: 200px 1fr; gap: 32px; align-items: center; }
    .fleet-ring-container { display: flex; align-items: center; justify-content: center; }
    .fleet-breakdown { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; }
    .fleet-item {
      display: flex; align-items: center; gap: 12px;
      padding: 14px 18px; background: var(--bg-card);
      border: 1px solid var(--border-subtle); border-radius: var(--radius-sm);
    }
    .fleet-item-dot { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
    .fleet-item-count { font-size: 24px; font-weight: 800; letter-spacing: -0.5px; color: var(--slate-900); }
    .fleet-item-label { font-size: 12px; color: var(--slate-400); }
    
    /* ---- Footer ---- */
    .report-footer {
      text-align: center; padding: 40px 0 20px;
      border-top: 1px solid var(--slate-200); margin-top: 48px;
    }
    .footer-brand { display: flex; align-items: center; justify-content: center; gap: 10px; margin-bottom: 12px; }
    .footer-icon {
      width: 28px; height: 28px; border-radius: 8px;
      background: linear-gradient(135deg, var(--indigo), var(--violet));
      display: flex; align-items: center; justify-content: center;
      font-size: 14px; box-shadow: 0 2px 8px rgba(99, 102, 241, 0.3);
    }
    .footer-name { font-weight: 700; color: var(--slate-600); font-size: 15px; }
    .footer-tagline { font-size: 12px; color: var(--slate-400); font-style: italic; margin-bottom: 4px; }
    .footer-method { font-size: 11px; color: var(--slate-300); }
  </style>
</head>
<body>
  <div class="container">
    
    <!-- Hero Header -->
    <header class="hero">
      <div class="hero-content">
        <div class="hero-top">
          <div>
            <div class="hero-icon">🔥</div>
            <div class="hero-title">Creative Fatigue Report</div>
            <div class="hero-subtitle">${escHtml(accountName)} · ${now} AEST</div>
          </div>
          <div class="hero-stat-box">
            <div class="hero-stat-value">${totalAds}</div>
            <div class="hero-stat-label">Ads Analyzed</div>
          </div>
        </div>
        <div class="hero-footer">
          <div class="hero-generated">Fatigue scoring v2.0 · 4-signal weighted analysis</div>
          <div class="hero-badge">
            <span class="badge-dot"></span>
            Powered by Ralph AI
          </div>
        </div>
      </div>
    </header>
    
    <!-- Summary Stats -->
    <div class="stats-grid">
      <div class="stat-card">
        <div class="stat-value" style="color:var(--emerald)">${statusCounts.healthy}</div>
        <div class="stat-label"><span class="stat-dot" style="background:var(--emerald)"></span> Healthy</div>
      </div>
      <div class="stat-card">
        <div class="stat-value" style="color:var(--amber)">${statusCounts.early_fatigue}</div>
        <div class="stat-label"><span class="stat-dot" style="background:var(--amber)"></span> Early Fatigue</div>
      </div>
      <div class="stat-card">
        <div class="stat-value" style="color:var(--rose)">${statusCounts.fatiguing}</div>
        <div class="stat-label"><span class="stat-dot" style="background:var(--rose)"></span> Fatiguing</div>
      </div>
      <div class="stat-card">
        <div class="stat-value" style="color:var(--slate-500)">${statusCounts.dead}</div>
        <div class="stat-label"><span class="stat-dot" style="background:var(--slate-500)"></span> Dead</div>
      </div>
      <div class="stat-card">
        <div class="stat-value" style="color:var(--slate-800)">$${totalSpend.toFixed(0)}</div>
        <div class="stat-label">14-Day Spend</div>
      </div>
      <div class="stat-card ${atRiskSpend > 0 ? 'stat-alert' : ''}">
        <div class="stat-value" style="color:${atRiskSpend > 0 ? 'var(--rose)' : 'var(--slate-400)'}">$${atRiskSpend.toFixed(0)}<span style="font-size:14px;font-weight:500">/day</span></div>
        <div class="stat-label">💸 At-Risk Spend</div>
      </div>
    </div>

    <!-- Fleet Health Overview -->
    <div class="fleet-section">
      <h2 class="section-title"><span class="section-bar"></span> Fleet Health Overview</h2>
      <div class="fleet-grid">
        <div class="fleet-ring-container">
          <svg width="180" height="180" viewBox="0 0 180 180">
            <defs>
              <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
                <stop offset="0%" stop-color="${fleetHealth.color}"/>
                <stop offset="100%" stop-color="${fleetHealth.color}" stop-opacity="0.6"/>
              </linearGradient>
            </defs>
            <circle cx="90" cy="90" r="70" fill="none" stroke="#e2e8f0" stroke-width="10"/>
            <circle cx="90" cy="90" r="70" fill="none" stroke="url(#ringGrad)" stroke-width="10"
              stroke-dasharray="${2 * Math.PI * 70}" stroke-dashoffset="${2 * Math.PI * 70 * (1 - (100 - avgFatigue) / 100)}"
              stroke-linecap="round" transform="rotate(-90 90 90)"/>
            <text x="90" y="82" text-anchor="middle" font-family="Inter, sans-serif" font-size="36" font-weight="900" fill="${fleetHealth.color}" letter-spacing="-2">${100 - avgFatigue}%</text>
            <text x="90" y="105" text-anchor="middle" font-family="Inter, sans-serif" font-size="11" fill="#94a3b8" font-weight="600" letter-spacing="1" text-transform="uppercase">${fleetHealth.label}</text>
          </svg>
        </div>
        <div class="fleet-breakdown">
          <div class="fleet-item">
            <span class="fleet-item-dot" style="background:var(--emerald);box-shadow:0 0 8px rgba(16,185,129,0.3)"></span>
            <div>
              <div class="fleet-item-count">${statusCounts.healthy}</div>
              <div class="fleet-item-label">Healthy — performing well</div>
            </div>
          </div>
          <div class="fleet-item">
            <span class="fleet-item-dot" style="background:var(--amber);box-shadow:0 0 8px rgba(245,158,11,0.3)"></span>
            <div>
              <div class="fleet-item-count">${statusCounts.early_fatigue}</div>
              <div class="fleet-item-label">Early fatigue — monitor closely</div>
            </div>
          </div>
          <div class="fleet-item">
            <span class="fleet-item-dot" style="background:var(--rose);box-shadow:0 0 8px rgba(244,63,94,0.3)"></span>
            <div>
              <div class="fleet-item-count">${statusCounts.fatiguing}</div>
              <div class="fleet-item-label">Fatiguing — action needed</div>
            </div>
          </div>
          <div class="fleet-item">
            <span class="fleet-item-dot" style="background:var(--slate-400)"></span>
            <div>
              <div class="fleet-item-count">${statusCounts.dead + statusCounts.insufficient_data}</div>
              <div class="fleet-item-label">Dead or insufficient data</div>
            </div>
          </div>
        </div>
      </div>
    </div>
    
    <!-- Ad Cards -->
    <h2 class="section-title"><span class="section-bar"></span> Individual Ad Analysis</h2>
    <div>
      ${adCards}
    </div>

    <!-- Footer -->
    <footer class="report-footer">
      <div class="footer-brand">
        <div class="footer-icon">⚡</div>
        <span class="footer-name">Ralph AI</span>
      </div>
      <p class="footer-tagline">This report was generated automatically by Ralph AI. No human touched it.</p>
      <p class="footer-method">Methodology: 4-signal weighted scoring — Frequency 25% · CTR Decline 30% · CPC Increase 20% · ROAS Decline 25%</p>
    </footer>
  </div>
</body>
</html>`;
}

function generateAdCard(ad) {
  if (ad.status === 'insufficient_data') {
    return `
    <div class="ad-card ad-card-nodata">
      <div class="ad-header">
        <div class="ad-info">
          <div class="ad-name-row">
            <span class="ad-status-icon">⚪</span>
            <span class="ad-name">${escHtml(ad.adName)}</span>
          </div>
          <div class="ad-meta">
            <span>📂 ${escHtml(ad.campaignName)}</span>
            <span class="ad-meta-divider">·</span>
            <span>${escHtml(ad.adsetName)}</span>
          </div>
        </div>
        <div class="score-badge score-badge-dead">
          <div style="font-size:12px;font-weight:600;color:var(--slate-400)">Insufficient Data</div>
        </div>
      </div>
    </div>`;
  }

  const statusClass = {
    healthy: 'ad-card-healthy',
    early_fatigue: 'ad-card-early',
    fatiguing: 'ad-card-fatiguing',
    dead: 'ad-card-dead',
  }[ad.status] || '';

  const scoreBadgeClass = {
    healthy: 'score-badge-healthy',
    early_fatigue: 'score-badge-early',
    fatiguing: 'score-badge-fatiguing',
    dead: 'score-badge-dead',
  }[ad.status] || 'score-badge-dead';

  const scoreValueClass = {
    healthy: 'score-value-healthy',
    early_fatigue: 'score-value-early',
    fatiguing: 'score-value-fatiguing',
    dead: 'score-value-dead',
  }[ad.status] || 'score-value-dead';

  const batteryGradient = {
    healthy: 'battery-gradient-healthy',
    early_fatigue: 'battery-gradient-early',
    fatiguing: 'battery-gradient-fatiguing',
    dead: 'battery-gradient-dead',
  }[ad.status] || 'battery-gradient-dead';

  const deliveryClass = (ad.effective_status === 'ACTIVE') ? 'ad-delivery-active' : 'ad-delivery-paused';

  return `
    <div class="ad-card ${statusClass}">
      <!-- Header -->
      <div class="ad-header">
        <div class="ad-info">
          <div class="ad-name-row">
            <span class="ad-status-icon">${ad.statusEmoji}</span>
            <span class="ad-name">${escHtml(ad.adName)}</span>
          </div>
          <div class="ad-meta">
            <span>📂 ${escHtml(ad.campaignName)}</span>
            <span class="ad-meta-divider">·</span>
            <span>${escHtml(ad.adsetName)}</span>
            <span class="ad-meta-divider">·</span>
            <span class="${deliveryClass}">${ad.effective_status || ad.status}</span>
          </div>
        </div>
        <div class="score-badge ${scoreBadgeClass}">
          <div class="score-value ${scoreValueClass}">${ad.fatigueScore}</div>
          <div class="score-label">${ad.statusLabel}</div>
        </div>
      </div>

      <!-- Battery Gauge -->
      <div class="battery-container">
        <div class="battery-labels">
          <span>Healthy</span>
          <span>Early Fatigue</span>
          <span>Fatiguing</span>
          <span>Dead</span>
        </div>
        <div class="battery">
          <div class="battery-zone" style="left:0;width:30%;background:var(--emerald)"></div>
          <div class="battery-zone" style="left:30%;width:30%;background:var(--amber)"></div>
          <div class="battery-zone" style="left:60%;width:20%;background:var(--rose)"></div>
          <div class="battery-zone" style="left:80%;width:20%;background:var(--slate-500)"></div>
          <div class="battery-fill ${batteryGradient}" style="width:${ad.fatigueScore}%"></div>
          <div class="battery-marker" style="left:${ad.fatigueScore}%"></div>
        </div>
      </div>

      <!-- Key Metrics -->
      <div class="metrics-grid">
        <div class="metric-box">
          <div class="metric-label">CTR</div>
          <div class="metric-value">${ad.summary.latestCtr}%</div>
          <div class="metric-sparkline">${renderSvgSparkline(ad.trends.ctr, 'ctr')}</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">CPC</div>
          <div class="metric-value">$${ad.summary.latestCpc}</div>
          <div class="metric-sparkline">${renderSvgSparkline(ad.trends.cpc, 'cpc')}</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">Frequency</div>
          <div class="metric-value">${ad.summary.latestFrequency}</div>
          <div class="metric-sparkline">${renderSvgSparkline(ad.trends.frequency, 'frequency')}</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">14d Spend</div>
          <div class="metric-value">$${ad.summary.totalSpend}</div>
          <div class="metric-sparkline">${renderSvgSparkline(ad.trends.spend, 'spend')}</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">Conversions</div>
          <div class="metric-value">${ad.summary.totalConversions}</div>
          <div class="metric-sparkline">${renderSvgSparkline(ad.trends.conversions, 'conversions')}</div>
        </div>
        <div class="metric-box">
          <div class="metric-label">CPA</div>
          <div class="metric-value">$${ad.summary.cpa}</div>
        </div>
      </div>

      <!-- Signal Breakdown -->
      <div class="signals-grid">
        ${renderSignalBar('Frequency', ad.signals.frequency, '#f97316')}
        ${renderSignalBar('CTR Decline', ad.signals.ctrDecline, '#ef4444')}
        ${renderSignalBar('CPC Increase', ad.signals.cpcIncrease, '#eab308')}
        ${renderSignalBar('ROAS Decline', ad.signals.roasDecline, '#8b5cf6')}
      </div>

      <!-- Recommendation -->
      ${ad.fatigueScore > 30 ? `
      <div class="recommendation ${ad.fatigueScore > 60 ? 'recommendation-danger' : ''}">
        <div class="recommendation-label">💡 Recommendation</div>
        <div class="recommendation-text">${escHtml(ad.recommendation)}</div>
      </div>` : ''}
    </div>`;
}

/**
 * Smooth SVG sparkline (not chunky bars)
 */
function renderSvgSparkline(values, metric) {
  if (!values || values.length < 2) return '';
  
  const width = 80;
  const height = 28;
  const padding = 2;
  
  const maxVal = Math.max(...values, 0.001);
  const minVal = Math.min(...values);
  const range = maxVal - minVal || 1;
  
  // Generate smooth curve points
  const points = values.map((v, i) => {
    const x = padding + (i / (values.length - 1)) * (width - padding * 2);
    const y = padding + (1 - (v - minVal) / range) * (height - padding * 2);
    return { x, y };
  });
  
  // Create smooth cubic bezier path
  let pathD = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const curr = points[i];
    const cpx1 = prev.x + (curr.x - prev.x) * 0.4;
    const cpx2 = curr.x - (curr.x - prev.x) * 0.4;
    pathD += ` C ${cpx1.toFixed(1)} ${prev.y.toFixed(1)}, ${cpx2.toFixed(1)} ${curr.y.toFixed(1)}, ${curr.x.toFixed(1)} ${curr.y.toFixed(1)}`;
  }
  
  // Fill path (closed to bottom)
  const fillD = pathD + ` L ${points[points.length-1].x.toFixed(1)} ${height} L ${points[0].x.toFixed(1)} ${height} Z`;
  
  // Determine color from trend
  const firstHalf = values.slice(0, Math.floor(values.length / 2));
  const secondHalf = values.slice(Math.floor(values.length / 2));
  const firstAvg = firstHalf.reduce((a,b) => a+b, 0) / firstHalf.length;
  const secondAvg = secondHalf.reduce((a,b) => a+b, 0) / secondHalf.length;
  
  let strokeColor, gradientId;
  if (metric === 'ctr' || metric === 'conversions') {
    // Higher is better
    const pctChange = firstAvg > 0 ? (secondAvg - firstAvg) / firstAvg : 0;
    strokeColor = pctChange >= 0 ? '#10b981' : pctChange > -0.15 ? '#f59e0b' : '#f43f5e';
  } else if (metric === 'cpc' || metric === 'frequency') {
    // Lower is better
    const pctChange = firstAvg > 0 ? (secondAvg - firstAvg) / firstAvg : 0;
    strokeColor = pctChange <= 0 ? '#10b981' : pctChange < 0.15 ? '#f59e0b' : '#f43f5e';
  } else {
    strokeColor = '#6366f1';
  }
  
  const id = 'sp' + Math.random().toString(36).slice(2, 8);
  
  return `<svg width="${width}" height="${height}" viewBox="0 0 ${width} ${height}" style="display:block">
    <defs>
      <linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="${strokeColor}" stop-opacity="0.25"/>
        <stop offset="100%" stop-color="${strokeColor}" stop-opacity="0.02"/>
      </linearGradient>
    </defs>
    <path d="${fillD}" fill="url(#${id})" stroke="none"/>
    <path d="${pathD}" fill="none" stroke="${strokeColor}" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    <circle cx="${points[points.length-1].x.toFixed(1)}" cy="${points[points.length-1].y.toFixed(1)}" r="2" fill="${strokeColor}"/>
  </svg>`;
}

function renderSignalBar(label, signal, color) {
  if (!signal) return '';
  const widthPct = Math.round(signal.score * 100);
  const scoreClass = signal.score > 0.5 ? 'signal-score-bad' : signal.score > 0.25 ? 'signal-score-warn' : 'signal-score-good';
  
  return `
    <div class="signal-box">
      <div class="signal-header">
        <span class="signal-name">${label}</span>
        <span class="signal-score ${scoreClass}">${(signal.score * 100).toFixed(0)}%</span>
      </div>
      <div class="signal-track">
        <div class="signal-fill" style="width:${widthPct}%;background:${color};"></div>
      </div>
      <div class="signal-detail">${escHtml(signal.detail)}</div>
    </div>`;
}

function escHtml(str) {
  if (!str) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
