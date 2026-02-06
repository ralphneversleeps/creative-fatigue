#!/usr/bin/env node

/**
 * Creative Fatigue Detection — Main Entry Point
 * 
 * Pulls live Meta Ads data, scores fatigue, generates reports.
 * 
 * Usage:
 *   META_ACCESS_TOKEN=xxx META_AD_ACCOUNT_ID=act_xxx node src/index.js
 */

import { fetchAdTimeSeries } from './meta-api.js';
import { analyzeAllAds } from './scoring-engine.js';
import { generateHtmlReport } from './report-html.js';
import { generateAlerts, generateSummaryMessage } from './alerts.js';
import { writeFileSync, mkdirSync } from 'fs';
import { join, dirname } from 'path';
import { fileURLToPath } from 'url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const OUTPUT_DIR = join(__dirname, '..', 'output');

async function main() {
  const accessToken = process.env.META_ACCESS_TOKEN;
  const adAccountId = process.env.META_AD_ACCOUNT_ID;
  const accountName = process.env.ACCOUNT_NAME || 'SWIFF';
  const skipPdf = process.argv.includes('--html-only');

  if (!accessToken || !adAccountId) {
    console.error('❌ Missing META_ACCESS_TOKEN or META_AD_ACCOUNT_ID');
    process.exit(1);
  }

  console.log(`\n🔥 Creative Fatigue Detection v2.0`);
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  console.log(`Account: ${accountName} (${adAccountId})`);
  console.log(`Period: Last 14 days\n`);

  // Step 1: Fetch data
  console.log('📡 Fetching ad time series from Meta API...');
  const adsData = await fetchAdTimeSeries(accessToken, adAccountId, 14);
  console.log(`  ✅ Got daily data for ${adsData.length} ads\n`);

  if (adsData.length === 0) {
    console.log('⚠️  No active ads with data found. Exiting.');
    process.exit(0);
  }

  // Step 2: Analyze
  console.log('🧠 Running fatigue analysis...');
  const analyzed = analyzeAllAds(adsData);
  
  // Print summary to console
  console.log('\n📊 Results:');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  for (const ad of analyzed) {
    const score = String(ad.fatigueScore).padStart(3);
    console.log(`  ${ad.statusEmoji} ${score}/100  ${ad.adName}`);
    if (ad.summary) {
      console.log(`            CTR: ${ad.summary.latestCtr}% | CPC: $${ad.summary.latestCpc} | Freq: ${ad.summary.latestFrequency} | CPA: $${ad.summary.cpa} | Spend: $${ad.summary.totalSpend}`);
    }
  }

  const healthy = analyzed.filter(a => a.status === 'healthy').length;
  const earlyFatigue = analyzed.filter(a => a.status === 'early_fatigue').length;
  const fatiguing = analyzed.filter(a => a.status === 'fatiguing').length;
  const dead = analyzed.filter(a => a.status === 'dead').length;
  console.log(`\n  🟢 ${healthy} Healthy | 🟡 ${earlyFatigue} Early Fatigue | 🔴 ${fatiguing} Fatiguing | ⚫ ${dead} Dead\n`);

  // Step 3: Generate outputs
  mkdirSync(OUTPUT_DIR, { recursive: true });
  const timestamp = new Date().toISOString().split('T')[0];

  // HTML Report
  console.log('📝 Generating HTML report...');
  const htmlReport = generateHtmlReport(analyzed, accountName);
  const htmlPath = join(OUTPUT_DIR, `fatigue-report-${timestamp}.html`);
  writeFileSync(htmlPath, htmlReport);
  console.log(`  ✅ ${htmlPath}`);

  // Also write a "latest" version
  const latestPath = join(OUTPUT_DIR, 'fatigue-report-latest.html');
  writeFileSync(latestPath, htmlReport);

  // PDF Report
  if (!skipPdf) {
    try {
      const { generatePdf } = await import('./pdf-generate.js');
      const pdfPath = join(OUTPUT_DIR, `fatigue-report-${timestamp}.pdf`);
      await generatePdf(htmlReport, pdfPath);
    } catch (err) {
      console.log(`  ⚠️  PDF generation skipped: ${err.message}`);
      console.log(`  (Install puppeteer: npm install puppeteer)`);
    }
  }

  // Alerts
  console.log('🚨 Generating alerts...');
  const alerts = generateAlerts(analyzed);
  if (alerts.hasAlerts) {
    console.log(`  ⚠️  ${alerts.alertCount} ads need attention!`);
    const alertPath = join(OUTPUT_DIR, `alerts-${timestamp}.txt`);
    writeFileSync(alertPath, alerts.messages.join('\n\n---\n\n'));
    console.log(`  ✅ ${alertPath}`);
  } else {
    console.log('  ✅ All ads healthy — no alerts needed');
  }

  // Telegram summary
  const summaryMsg = generateSummaryMessage(analyzed, accountName);
  const summaryPath = join(OUTPUT_DIR, `summary-${timestamp}.txt`);
  writeFileSync(summaryPath, summaryMsg);
  console.log(`  ✅ ${summaryPath}`);

  // JSON data dump for further analysis
  const jsonPath = join(OUTPUT_DIR, `fatigue-data-${timestamp}.json`);
  writeFileSync(jsonPath, JSON.stringify(analyzed, null, 2));
  console.log(`  ✅ ${jsonPath}`);

  console.log('\n✨ Done! Open the HTML report for the full visual breakdown.');
  console.log(`   file://${latestPath}\n`);

  // Return data for programmatic use
  return { analyzed, alerts, summaryMsg };
}

main().catch(err => {
  console.error('💥 Fatal error:', err.message);
  console.error(err.stack);
  process.exit(1);
});
