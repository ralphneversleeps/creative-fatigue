/**
 * Creative Fatigue Scoring Engine
 * 
 * 4 signals weighted into a 0-100 fatigue score:
 *   - Frequency trend (0.25)
 *   - CTR decline (0.30)
 *   - CPC increase (0.20)
 *   - ROAS/efficiency decline (0.25)
 */

const WEIGHTS = {
  frequency: 0.25,
  ctrDecline: 0.30,
  cpcIncrease: 0.20,
  roasDecline: 0.25,
};

/**
 * Analyze a single ad's time series data and produce a fatigue report
 */
export function analyzeAd(adData) {
  const { dailyData } = adData;
  
  if (dailyData.length < 3) {
    return {
      ...adData,
      fatigueScore: 0,
      status: 'insufficient_data',
      statusEmoji: '⚪',
      statusLabel: 'Insufficient Data',
      signals: {},
      trends: {},
      recommendation: 'Not enough data to assess fatigue (need 3+ days).',
    };
  }

  // Calculate signals
  const freqSignal = calcFrequencySignal(dailyData);
  const ctrSignal = calcCtrDeclineSignal(dailyData);
  const cpcSignal = calcCpcIncreaseSignal(dailyData);
  const roasSignal = calcRoasDeclineSignal(dailyData);

  // Weighted fatigue score
  const fatigueScore = Math.round(
    (freqSignal.score * WEIGHTS.frequency +
     ctrSignal.score * WEIGHTS.ctrDecline +
     cpcSignal.score * WEIGHTS.cpcIncrease +
     roasSignal.score * WEIGHTS.roasDecline) * 100
  );

  const clampedScore = Math.max(0, Math.min(100, fatigueScore));

  // Classification
  const { status, statusEmoji, statusLabel } = classify(clampedScore);

  // Trends for sparklines
  const trends = {
    ctr: dailyData.map(d => d.ctr),
    cpc: dailyData.map(d => d.cpc),
    cpm: dailyData.map(d => d.cpm),
    frequency: dailyData.map(d => d.frequency),
    spend: dailyData.map(d => d.spend),
    conversions: dailyData.map(d => d.conversions),
    dates: dailyData.map(d => d.date),
  };

  // Summary stats
  const totalSpend = dailyData.reduce((s, d) => s + d.spend, 0);
  const avgDailySpend = totalSpend / dailyData.length;
  const latestCtr = dailyData[dailyData.length - 1]?.ctr || 0;
  const latestCpc = dailyData[dailyData.length - 1]?.cpc || 0;
  const latestFreq = dailyData[dailyData.length - 1]?.frequency || 0;
  const totalConversions = dailyData.reduce((s, d) => s + d.conversions, 0);
  const cpa = totalConversions > 0 ? totalSpend / totalConversions : 0;

  // Recommendation
  const recommendation = generateRecommendation(clampedScore, freqSignal, ctrSignal, cpcSignal, roasSignal, avgDailySpend);

  return {
    ...adData,
    fatigueScore: clampedScore,
    status,
    statusEmoji,
    statusLabel,
    signals: {
      frequency: freqSignal,
      ctrDecline: ctrSignal,
      cpcIncrease: cpcSignal,
      roasDecline: roasSignal,
    },
    trends,
    summary: {
      totalSpend: totalSpend.toFixed(2),
      avgDailySpend: avgDailySpend.toFixed(2),
      latestCtr: latestCtr.toFixed(2),
      latestCpc: latestCpc.toFixed(2),
      latestFrequency: latestFreq.toFixed(2),
      totalConversions,
      cpa: cpa.toFixed(2),
      daysOfData: dailyData.length,
    },
    recommendation,
  };
}

/**
 * Frequency signal: 0 if <2, linear to 1.0 at 4+
 * Also factors in trend (rising frequency is worse)
 */
function calcFrequencySignal(data) {
  const recentFreqs = data.slice(-7).map(d => d.frequency).filter(f => f > 0);
  if (recentFreqs.length === 0) return { score: 0, detail: 'No frequency data' };

  const avgFreq = recentFreqs.reduce((a, b) => a + b, 0) / recentFreqs.length;
  const latestFreq = recentFreqs[recentFreqs.length - 1];

  // Base score from absolute frequency
  let baseScore = 0;
  if (latestFreq >= 4) baseScore = 1.0;
  else if (latestFreq >= 2) baseScore = (latestFreq - 2) / 2;
  else baseScore = 0;

  // Trend bonus: if frequency is rising, add penalty
  const trendPct = calcTrendPct(recentFreqs);
  const trendBonus = trendPct > 0 ? Math.min(trendPct / 50, 0.3) : 0;

  const score = Math.min(1.0, baseScore + trendBonus);

  return {
    score,
    avgFrequency: avgFreq.toFixed(2),
    latestFrequency: latestFreq.toFixed(2),
    trend: trendPct.toFixed(1) + '%',
    detail: latestFreq >= 3 ? 'High frequency' : latestFreq >= 2 ? 'Moderate frequency' : 'Low frequency',
  };
}

/**
 * CTR decline: 0 if stable/rising, 1.0 if -30%+ over recent window
 */
function calcCtrDeclineSignal(data) {
  const ctrs = data.map(d => d.ctr).filter(c => c > 0);
  if (ctrs.length < 3) return { score: 0, detail: 'Insufficient CTR data' };

  // Compare first half vs second half
  const firstHalf = ctrs.slice(0, Math.floor(ctrs.length / 2));
  const secondHalf = ctrs.slice(Math.floor(ctrs.length / 2));
  const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
  const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;

  const changePct = firstAvg > 0 ? ((secondAvg - firstAvg) / firstAvg) * 100 : 0;

  // Score: 0 if no decline, 1.0 if -30%+
  let score = 0;
  if (changePct < 0) {
    const decline = Math.abs(changePct);
    score = Math.min(1.0, decline / 30);
  }

  return {
    score,
    firstHalfAvg: firstAvg.toFixed(2),
    secondHalfAvg: secondAvg.toFixed(2),
    changePct: changePct.toFixed(1) + '%',
    detail: changePct < -15 ? 'CTR declining significantly' : changePct < 0 ? 'CTR declining slightly' : 'CTR stable/improving',
  };
}

/**
 * CPC increase: 0 if stable/falling, 1.0 if +40%+
 */
function calcCpcIncreaseSignal(data) {
  const cpcs = data.map(d => d.cpc).filter(c => c > 0);
  if (cpcs.length < 3) return { score: 0, detail: 'Insufficient CPC data' };

  const firstHalf = cpcs.slice(0, Math.floor(cpcs.length / 2));
  const secondHalf = cpcs.slice(Math.floor(cpcs.length / 2));
  const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
  const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;

  const changePct = firstAvg > 0 ? ((secondAvg - firstAvg) / firstAvg) * 100 : 0;

  let score = 0;
  if (changePct > 0) {
    score = Math.min(1.0, changePct / 40);
  }

  return {
    score,
    firstHalfAvg: firstAvg.toFixed(2),
    secondHalfAvg: secondAvg.toFixed(2),
    changePct: changePct.toFixed(1) + '%',
    detail: changePct > 20 ? 'CPC rising significantly' : changePct > 0 ? 'CPC rising slightly' : 'CPC stable/falling',
  };
}

/**
 * ROAS/efficiency decline: uses cost-per-result or conversions/spend ratio
 */
function calcRoasDeclineSignal(data) {
  // Calculate efficiency: conversions per dollar spent
  const efficiencies = data.map(d => d.spend > 0 ? d.conversions / d.spend : 0).filter(e => e > 0);
  
  if (efficiencies.length < 3) {
    // Fallback: use CPA trend instead
    const cpas = data.map(d => d.costPerResult).filter(c => c > 0);
    if (cpas.length < 3) return { score: 0, detail: 'Insufficient conversion data' };
    
    const firstHalf = cpas.slice(0, Math.floor(cpas.length / 2));
    const secondHalf = cpas.slice(Math.floor(cpas.length / 2));
    const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
    const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;
    const changePct = firstAvg > 0 ? ((secondAvg - firstAvg) / firstAvg) * 100 : 0;

    let score = 0;
    if (changePct > 0) { // CPA rising = bad
      score = Math.min(1.0, changePct / 40);
    }

    return {
      score,
      metric: 'CPA',
      changePct: changePct.toFixed(1) + '%',
      detail: changePct > 20 ? 'CPA rising significantly' : changePct > 0 ? 'CPA rising' : 'CPA stable/improving',
    };
  }

  const firstHalf = efficiencies.slice(0, Math.floor(efficiencies.length / 2));
  const secondHalf = efficiencies.slice(Math.floor(efficiencies.length / 2));
  const firstAvg = firstHalf.reduce((a, b) => a + b, 0) / firstHalf.length;
  const secondAvg = secondHalf.reduce((a, b) => a + b, 0) / secondHalf.length;
  const changePct = firstAvg > 0 ? ((secondAvg - firstAvg) / firstAvg) * 100 : 0;

  let score = 0;
  if (changePct < 0) { // Efficiency declining = bad
    score = Math.min(1.0, Math.abs(changePct) / 40);
  }

  return {
    score,
    metric: 'Efficiency',
    changePct: changePct.toFixed(1) + '%',
    detail: changePct < -20 ? 'Efficiency declining significantly' : changePct < 0 ? 'Efficiency declining' : 'Efficiency stable/improving',
  };
}

function classify(score) {
  if (score <= 30) return { status: 'healthy', statusEmoji: '🟢', statusLabel: 'Healthy' };
  if (score <= 60) return { status: 'early_fatigue', statusEmoji: '🟡', statusLabel: 'Early Fatigue' };
  if (score <= 80) return { status: 'fatiguing', statusEmoji: '🔴', statusLabel: 'Fatiguing' };
  return { status: 'dead', statusEmoji: '⚫', statusLabel: 'Dead — Pause Now' };
}

function generateRecommendation(score, freq, ctr, cpc, roas) {
  if (score <= 30) return 'Ad is performing well. Continue monitoring.';
  
  const tips = [];
  if (freq.score > 0.5) tips.push('Audience is seeing this ad too frequently — consider expanding audience or rotating creative.');
  if (ctr.score > 0.5) tips.push('CTR is declining — the creative is losing attention. Test new hooks or visuals.');
  if (cpc.score > 0.5) tips.push('CPC is rising — competition or fatigue is driving costs up.');
  if (roas.score > 0.5) tips.push('Conversion efficiency is dropping — the offer may need refreshing.');
  
  if (score > 80) {
    tips.unshift('⚠️ PAUSE THIS AD within 24 hours. It is actively wasting budget.');
  } else if (score > 60) {
    tips.unshift('🚨 Act within 48 hours — this ad is fatiguing fast.');
  } else {
    tips.unshift('👀 Monitor closely — early signs of fatigue detected.');
  }
  
  return tips.join('\n');
}

function calcTrendPct(values) {
  if (values.length < 2) return 0;
  const first = values[0];
  const last = values[values.length - 1];
  return first > 0 ? ((last - first) / first) * 100 : 0;
}

/**
 * Analyze all ads and sort by fatigue score
 */
export function analyzeAllAds(adsData) {
  return adsData
    .map(analyzeAd)
    .sort((a, b) => b.fatigueScore - a.fatigueScore);
}
