/**
 * Generate a beautiful HTML fatigue report with Tailwind CSS + sparklines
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

  const adCards = analyzedAds.map(ad => generateAdCard(ad)).join('\n');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Creative Fatigue Report — ${accountName}</title>
  <script src="https://cdn.tailwindcss.com"></script>
  <style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700;800&display=swap');
    body { font-family: 'Inter', sans-serif; }
    .sparkline { display: inline-flex; align-items: flex-end; gap: 1px; height: 32px; }
    .sparkline .bar { width: 4px; border-radius: 1px 1px 0 0; transition: all 0.2s; min-height: 2px; }
    .sparkline .bar:hover { opacity: 0.8; transform: scaleY(1.1); }
    .fatigue-meter { height: 8px; border-radius: 4px; background: linear-gradient(to right, #22c55e 0%, #22c55e 30%, #eab308 30%, #eab308 60%, #ef4444 60%, #ef4444 80%, #1f2937 80%, #1f2937 100%); position: relative; }
    .fatigue-needle { position: absolute; top: -4px; width: 3px; height: 16px; background: white; border: 2px solid #111; border-radius: 2px; transform: translateX(-50%); }
    .signal-bar { height: 6px; border-radius: 3px; }
    .card-glow-red { box-shadow: 0 0 20px rgba(239, 68, 68, 0.15); }
    .card-glow-yellow { box-shadow: 0 0 20px rgba(234, 179, 8, 0.1); }
    .fade-in { animation: fadeIn 0.3s ease-in; }
    @keyframes fadeIn { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
  </style>
</head>
<body class="bg-gray-950 text-white min-h-screen">
  <!-- Header -->
  <div class="bg-gradient-to-r from-gray-900 via-gray-900 to-gray-800 border-b border-gray-800">
    <div class="max-w-7xl mx-auto px-6 py-8">
      <div class="flex items-center justify-between">
        <div>
          <div class="flex items-center gap-3 mb-2">
            <div class="w-10 h-10 bg-gradient-to-br from-orange-500 to-red-600 rounded-lg flex items-center justify-center text-xl">🔥</div>
            <h1 class="text-2xl font-bold tracking-tight">Creative Fatigue Report</h1>
          </div>
          <p class="text-gray-400 text-sm">${accountName} — Generated ${now} AEST</p>
        </div>
        <div class="text-right">
          <div class="text-3xl font-bold">${analyzedAds.length}</div>
          <div class="text-gray-400 text-xs uppercase tracking-wider">Ads Analyzed</div>
        </div>
      </div>
    </div>
  </div>

  <!-- Summary Stats -->
  <div class="max-w-7xl mx-auto px-6 py-6">
    <div class="grid grid-cols-2 md:grid-cols-6 gap-4 mb-8">
      <div class="bg-gray-900 rounded-xl p-4 border border-gray-800">
        <div class="text-2xl font-bold text-green-400">${statusCounts.healthy}</div>
        <div class="text-xs text-gray-400 mt-1">🟢 Healthy</div>
      </div>
      <div class="bg-gray-900 rounded-xl p-4 border border-gray-800">
        <div class="text-2xl font-bold text-yellow-400">${statusCounts.early_fatigue}</div>
        <div class="text-xs text-gray-400 mt-1">🟡 Early Fatigue</div>
      </div>
      <div class="bg-gray-900 rounded-xl p-4 border border-gray-800">
        <div class="text-2xl font-bold text-red-400">${statusCounts.fatiguing}</div>
        <div class="text-xs text-gray-400 mt-1">🔴 Fatiguing</div>
      </div>
      <div class="bg-gray-900 rounded-xl p-4 border border-gray-800">
        <div class="text-2xl font-bold text-gray-400">${statusCounts.dead}</div>
        <div class="text-xs text-gray-400 mt-1">⚫ Dead</div>
      </div>
      <div class="bg-gray-900 rounded-xl p-4 border border-gray-800">
        <div class="text-2xl font-bold text-white">$${totalSpend.toFixed(0)}</div>
        <div class="text-xs text-gray-400 mt-1">14-Day Spend</div>
      </div>
      <div class="bg-gray-900 rounded-xl p-4 border border-gray-800 ${atRiskSpend > 0 ? 'border-red-900' : ''}">
        <div class="text-2xl font-bold ${atRiskSpend > 0 ? 'text-red-400' : 'text-gray-500'}">$${atRiskSpend.toFixed(0)}/day</div>
        <div class="text-xs text-gray-400 mt-1">💸 At-Risk Spend</div>
      </div>
    </div>

    <!-- Ad Cards -->
    <div class="space-y-4">
      ${adCards}
    </div>

    <!-- Footer -->
    <div class="mt-12 mb-8 text-center text-gray-600 text-xs">
      <p>Creative Fatigue Detection v1.0 — Built by Ralph</p>
      <p class="mt-1">Methodology: 4-signal weighted scoring (Frequency 25%, CTR Decline 30%, CPC Increase 20%, ROAS Decline 25%)</p>
    </div>
  </div>
</body>
</html>`;
}

function generateAdCard(ad) {
  if (ad.status === 'insufficient_data') {
    return `
    <div class="bg-gray-900 rounded-xl p-5 border border-gray-800 fade-in opacity-50">
      <div class="flex items-center justify-between">
        <div>
          <span class="text-gray-500 text-lg mr-2">⚪</span>
          <span class="font-medium text-gray-400">${escHtml(ad.adName)}</span>
          <span class="text-gray-600 text-sm ml-3">${escHtml(ad.campaignName)}</span>
        </div>
        <span class="text-xs text-gray-600 bg-gray-800 px-2 py-1 rounded">Insufficient Data</span>
      </div>
    </div>`;
  }

  const borderColor = {
    healthy: 'border-gray-800',
    early_fatigue: 'border-yellow-900/50',
    fatiguing: 'border-red-900/50',
    dead: 'border-red-800',
  }[ad.status] || 'border-gray-800';

  const glowClass = {
    fatiguing: 'card-glow-red',
    dead: 'card-glow-red',
    early_fatigue: 'card-glow-yellow',
  }[ad.status] || '';

  const scoreBg = {
    healthy: 'bg-green-500/10 text-green-400',
    early_fatigue: 'bg-yellow-500/10 text-yellow-400',
    fatiguing: 'bg-red-500/10 text-red-400',
    dead: 'bg-gray-700 text-white',
  }[ad.status] || 'bg-gray-800 text-gray-400';

  return `
    <div class="bg-gray-900 rounded-xl p-6 border ${borderColor} ${glowClass} fade-in">
      <!-- Header -->
      <div class="flex items-start justify-between mb-4">
        <div class="flex-1 min-w-0">
          <div class="flex items-center gap-2 mb-1">
            <span class="text-lg">${ad.statusEmoji}</span>
            <h3 class="font-semibold text-white truncate">${escHtml(ad.adName)}</h3>
          </div>
          <div class="flex items-center gap-3 text-xs text-gray-500">
            <span>📂 ${escHtml(ad.campaignName)}</span>
            <span>•</span>
            <span>${escHtml(ad.adsetName)}</span>
            <span>•</span>
            <span class="uppercase ${ad.status === 'ACTIVE' || ad.effective_status === 'ACTIVE' ? 'text-green-600' : 'text-gray-600'}">${ad.effective_status || ad.status}</span>
          </div>
        </div>
        <div class="flex items-center gap-3 ml-4">
          <div class="${scoreBg} px-3 py-2 rounded-lg text-center">
            <div class="text-2xl font-bold">${ad.fatigueScore}</div>
            <div class="text-[10px] uppercase tracking-wider opacity-75">${ad.statusLabel}</div>
          </div>
        </div>
      </div>

      <!-- Fatigue Meter -->
      <div class="mb-4">
        <div class="fatigue-meter">
          <div class="fatigue-needle" style="left: ${ad.fatigueScore}%"></div>
        </div>
      </div>

      <!-- Key Metrics -->
      <div class="grid grid-cols-2 md:grid-cols-6 gap-3 mb-4">
        <div class="bg-gray-800/50 rounded-lg p-3">
          <div class="text-[10px] text-gray-500 uppercase tracking-wider">CTR</div>
          <div class="text-sm font-semibold">${ad.summary.latestCtr}%</div>
          ${renderMiniSparkline(ad.trends.ctr, 'ctr')}
        </div>
        <div class="bg-gray-800/50 rounded-lg p-3">
          <div class="text-[10px] text-gray-500 uppercase tracking-wider">CPC</div>
          <div class="text-sm font-semibold">$${ad.summary.latestCpc}</div>
          ${renderMiniSparkline(ad.trends.cpc, 'cpc')}
        </div>
        <div class="bg-gray-800/50 rounded-lg p-3">
          <div class="text-[10px] text-gray-500 uppercase tracking-wider">Frequency</div>
          <div class="text-sm font-semibold">${ad.summary.latestFrequency}</div>
          ${renderMiniSparkline(ad.trends.frequency, 'frequency')}
        </div>
        <div class="bg-gray-800/50 rounded-lg p-3">
          <div class="text-[10px] text-gray-500 uppercase tracking-wider">14d Spend</div>
          <div class="text-sm font-semibold">$${ad.summary.totalSpend}</div>
          ${renderMiniSparkline(ad.trends.spend, 'spend')}
        </div>
        <div class="bg-gray-800/50 rounded-lg p-3">
          <div class="text-[10px] text-gray-500 uppercase tracking-wider">Conversions</div>
          <div class="text-sm font-semibold">${ad.summary.totalConversions}</div>
          ${renderMiniSparkline(ad.trends.conversions, 'conversions')}
        </div>
        <div class="bg-gray-800/50 rounded-lg p-3">
          <div class="text-[10px] text-gray-500 uppercase tracking-wider">CPA</div>
          <div class="text-sm font-semibold">$${ad.summary.cpa}</div>
        </div>
      </div>

      <!-- Signal Breakdown -->
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3 mb-4">
        ${renderSignalBar('Frequency', ad.signals.frequency, '#f97316')}
        ${renderSignalBar('CTR Decline', ad.signals.ctrDecline, '#ef4444')}
        ${renderSignalBar('CPC Increase', ad.signals.cpcIncrease, '#eab308')}
        ${renderSignalBar('ROAS Decline', ad.signals.roasDecline, '#8b5cf6')}
      </div>

      <!-- Recommendation -->
      ${ad.fatigueScore > 30 ? `
      <div class="bg-gray-800/30 rounded-lg p-3 border-l-2 ${ad.fatigueScore > 60 ? 'border-red-500' : 'border-yellow-500'}">
        <div class="text-[10px] text-gray-500 uppercase tracking-wider mb-1">💡 Recommendation</div>
        <div class="text-xs text-gray-300 whitespace-pre-line">${escHtml(ad.recommendation)}</div>
      </div>` : ''}
    </div>`;
}

function renderMiniSparkline(values, metric) {
  if (!values || values.length === 0) return '';
  
  const maxVal = Math.max(...values, 0.001);
  const bars = values.map((v, i) => {
    const height = Math.max(2, (v / maxVal) * 24);
    // Color logic: for CTR, green→red as it drops. For CPC/frequency, green→red as it rises.
    const isLast = i === values.length - 1;
    let color;
    if (metric === 'ctr' || metric === 'conversions') {
      // Higher is better
      const ratio = v / maxVal;
      color = ratio > 0.7 ? '#22c55e' : ratio > 0.4 ? '#eab308' : '#ef4444';
    } else if (metric === 'cpc' || metric === 'frequency') {
      // Lower is better
      const ratio = v / maxVal;
      color = ratio < 0.4 ? '#22c55e' : ratio < 0.7 ? '#eab308' : '#ef4444';
    } else {
      color = isLast ? '#60a5fa' : '#475569';
    }
    return `<div class="bar" style="height:${height}px;background:${color};" title="${values[i]?.toFixed(2)}"></div>`;
  }).join('');

  return `<div class="sparkline mt-1">${bars}</div>`;
}

function renderSignalBar(label, signal, color) {
  if (!signal) return '';
  const widthPct = Math.round(signal.score * 100);
  return `
    <div class="bg-gray-800/50 rounded-lg p-2">
      <div class="flex justify-between items-center mb-1">
        <span class="text-[10px] text-gray-500">${label}</span>
        <span class="text-[10px] font-mono ${signal.score > 0.5 ? 'text-red-400' : signal.score > 0.25 ? 'text-yellow-400' : 'text-green-400'}">${(signal.score * 100).toFixed(0)}%</span>
      </div>
      <div class="signal-bar bg-gray-700 w-full">
        <div class="signal-bar" style="width:${widthPct}%;background:${color};"></div>
      </div>
      <div class="text-[9px] text-gray-600 mt-1">${escHtml(signal.detail)}</div>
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
