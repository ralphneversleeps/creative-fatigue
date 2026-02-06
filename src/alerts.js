/**
 * Generate Telegram-formatted alert messages for fatiguing/dead ads
 */

export function generateAlerts(analyzedAds) {
  const alertAds = analyzedAds.filter(a => a.fatigueScore > 60);
  
  if (alertAds.length === 0) {
    return {
      hasAlerts: false,
      summary: '✅ All ads are healthy — no fatigue alerts.',
      messages: [],
    };
  }

  const messages = alertAds.map(ad => formatAdAlert(ad));
  
  const summary = [
    `🔥 **CREATIVE FATIGUE ALERT**`,
    ``,
    `${alertAds.length} ad${alertAds.length > 1 ? 's' : ''} need${alertAds.length === 1 ? 's' : ''} attention:`,
    '',
    ...alertAds.map(ad => `${ad.statusEmoji} **${ad.fatigueScore}/100** — ${ad.adName}`),
    '',
    `💸 Combined at-risk spend: $${alertAds.reduce((s, a) => s + parseFloat(a.summary?.avgDailySpend || 0), 0).toFixed(0)}/day`,
  ].join('\n');

  return {
    hasAlerts: true,
    summary,
    messages,
    alertCount: alertAds.length,
  };
}

function formatAdAlert(ad) {
  const trends = ad.trends;
  const dates = trends?.dates || [];
  
  // Calculate 7-day changes
  const ctrStart = trends.ctr?.[0] || 0;
  const ctrEnd = trends.ctr?.[trends.ctr.length - 1] || 0;
  const ctrChange = ctrStart > 0 ? ((ctrEnd - ctrStart) / ctrStart * 100).toFixed(0) : 'N/A';

  const freqStart = trends.frequency?.[0] || 0;
  const freqEnd = trends.frequency?.[trends.frequency.length - 1] || 0;
  const freqChange = freqStart > 0 ? ((freqEnd - freqStart) / freqStart * 100).toFixed(0) : 'N/A';

  const cpcStart = trends.cpc?.[0] || 0;
  const cpcEnd = trends.cpc?.[trends.cpc.length - 1] || 0;
  const cpcChange = cpcStart > 0 ? ((cpcEnd - cpcStart) / cpcStart * 100).toFixed(0) : 'N/A';

  const avgDailySpend = parseFloat(ad.summary?.avgDailySpend || 0);
  const projectedWaste = (avgDailySpend * 7).toFixed(0);

  return [
    `🔥 **CREATIVE FATIGUE ALERT**`,
    ``,
    `**Ad:** ${ad.adName}`,
    `**Campaign:** ${ad.campaignName}`,
    `**Status:** ${ad.statusEmoji} ${ad.statusLabel} (score: ${ad.fatigueScore}/100)`,
    ``,
    `📉 **14-Day Trends:**`,
    `• CTR: ${ctrStart.toFixed(1)}% → ${ctrEnd.toFixed(1)}% (${ctrChange}%)`,
    `• Frequency: ${freqStart.toFixed(1)} → ${freqEnd.toFixed(1)} (${freqChange}%)`,
    `• CPC: $${cpcStart.toFixed(2)} → $${cpcEnd.toFixed(2)} (${cpcChange}%)`,
    ``,
    `💸 **Spend at Risk:** ~$${avgDailySpend.toFixed(0)}/day`,
    `(Est. $${projectedWaste} wasted if left running 7 more days)`,
    ``,
    `💡 **Recommendation:**`,
    ad.recommendation,
  ].join('\n');
}

/**
 * Generate a full summary message (for Telegram group)
 */
export function generateSummaryMessage(analyzedAds, accountName = 'SWIFF') {
  const healthy = analyzedAds.filter(a => a.status === 'healthy');
  const earlyFatigue = analyzedAds.filter(a => a.status === 'early_fatigue');
  const fatiguing = analyzedAds.filter(a => a.status === 'fatiguing');
  const dead = analyzedAds.filter(a => a.status === 'dead');
  const noData = analyzedAds.filter(a => a.status === 'insufficient_data');

  const lines = [
    `📊 **Creative Fatigue Report — ${accountName}**`,
    ``,
    `🟢 Healthy: ${healthy.length}`,
    `🟡 Early Fatigue: ${earlyFatigue.length}`,
    `🔴 Fatiguing: ${fatiguing.length}`,
    `⚫ Dead: ${dead.length}`,
    noData.length > 0 ? `⚪ Insufficient Data: ${noData.length}` : '',
    ``,
  ];

  // Top-line per ad
  const scored = analyzedAds.filter(a => a.status !== 'insufficient_data');
  if (scored.length > 0) {
    lines.push(`**All Ads (by fatigue score):**`);
    scored.forEach(ad => {
      lines.push(`${ad.statusEmoji} **${ad.fatigueScore}** — ${ad.adName} (CTR: ${ad.summary.latestCtr}%, Freq: ${ad.summary.latestFrequency}, CPA: $${ad.summary.cpa})`);
    });
  }

  // Action items
  const actionable = [...fatiguing, ...dead];
  if (actionable.length > 0) {
    lines.push('');
    lines.push(`⚡ **Action Required:**`);
    actionable.forEach(ad => {
      const action = ad.status === 'dead' ? 'PAUSE NOW' : 'Review within 48h';
      lines.push(`• ${ad.adName} → ${action} ($${ad.summary.avgDailySpend}/day at risk)`);
    });
  }

  return lines.filter(l => l !== undefined).join('\n');
}
