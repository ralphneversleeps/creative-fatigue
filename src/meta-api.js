/**
 * Meta Marketing API — Fetch ad-level time series data
 * Uses account-level insights endpoint with ad-level breakdown for efficiency
 */

const BASE_URL = 'https://graph.facebook.com/v21.0';

/**
 * Fetch all active ads with daily time-series metrics for the last N days
 * Uses account-level insights with ad-level detail (much faster than per-ad calls)
 */
export async function fetchAdTimeSeries(accessToken, adAccountId, days = 14) {
  const since = new Date();
  since.setDate(since.getDate() - days);
  const sinceStr = since.toISOString().split('T')[0];
  const untilStr = new Date().toISOString().split('T')[0];

  // Step 1: Get all ads for name/campaign mapping
  console.log('  Fetching ad metadata...');
  const adMeta = await fetchAdMetadata(accessToken, adAccountId);
  console.log(`  Found ${Object.keys(adMeta).length} ads`);

  // Step 2: Fetch ALL ad-level insights in one paginated call
  console.log('  Fetching insights (account-level, daily breakdown)...');
  const insightsByAd = await fetchAccountInsights(accessToken, adAccountId, sinceStr, untilStr);
  console.log(`  Got data for ${Object.keys(insightsByAd).length} ads with impressions`);

  // Step 3: Merge
  const results = [];
  for (const [adId, dailyData] of Object.entries(insightsByAd)) {
    const meta = adMeta[adId] || {};
    if (dailyData.length > 0) {
      results.push({
        adId,
        adName: meta.name || `Ad ${adId}`,
        adsetName: meta.adsetName || 'Unknown Adset',
        campaignName: meta.campaignName || 'Unknown Campaign',
        effective_status: meta.effective_status || 'UNKNOWN',
        dailyData: dailyData.sort((a, b) => a.date.localeCompare(b.date)),
      });
    }
  }

  return results;
}

async function fetchAdMetadata(accessToken, adAccountId) {
  const adMeta = {};
  let url = `${BASE_URL}/${adAccountId}/ads?fields=id,name,effective_status,adset{name},campaign{name}&filtering=[{"field":"effective_status","operator":"IN","value":["ACTIVE","PAUSED"]}]&limit=500&access_token=${accessToken}`;

  while (url) {
    const resp = await fetch(url);
    const data = await resp.json();
    if (data.error) throw new Error(`Meta API error: ${data.error.message}`);
    for (const ad of (data.data || [])) {
      adMeta[ad.id] = {
        name: ad.name,
        effective_status: ad.effective_status,
        adsetName: ad.adset?.name || 'Unknown Adset',
        campaignName: ad.campaign?.name || 'Unknown Campaign',
      };
    }
    url = data.paging?.next || null;
  }

  return adMeta;
}

async function fetchAccountInsights(accessToken, adAccountId, since, until) {
  const fields = [
    'ad_id',
    'ad_name',
    'date_start',
    'impressions',
    'clicks',
    'ctr',
    'cpc',
    'cpm',
    'spend',
    'frequency',
    'actions',
    'cost_per_action_type',
    'action_values',
  ].join(',');

  const insightsByAd = {};
  let url = `${BASE_URL}/${adAccountId}/insights?fields=${fields}&time_range={"since":"${since}","until":"${until}"}&time_increment=1&level=ad&limit=500&access_token=${accessToken}`;

  let pageCount = 0;
  while (url) {
    pageCount++;
    const resp = await fetch(url);
    const data = await resp.json();
    if (data.error) throw new Error(`Meta API error: ${data.error.message}`);

    for (const row of (data.data || [])) {
      const adId = row.ad_id;
      if (!insightsByAd[adId]) insightsByAd[adId] = [];
      insightsByAd[adId].push({
        date: row.date_start,
        impressions: parseFloat(row.impressions || 0),
        clicks: parseFloat(row.clicks || 0),
        ctr: parseFloat(row.ctr || 0),
        cpc: parseFloat(row.cpc || 0),
        cpm: parseFloat(row.cpm || 0),
        spend: parseFloat(row.spend || 0),
        frequency: parseFloat(row.frequency || 0),
        conversions: extractConversions(row.actions),
        conversionValue: extractConversionValue(row.action_values),
        costPerResult: extractCostPerResult(row.cost_per_action_type),
      });
    }

    if (pageCount % 5 === 0) {
      console.log(`    ... page ${pageCount}, ${Object.keys(insightsByAd).length} ads so far`);
    }

    url = data.paging?.next || null;
  }
  
  console.log(`  Fetched ${pageCount} pages of insights`);
  return insightsByAd;
}

function extractConversions(actions) {
  if (!actions) return 0;
  const conversionTypes = ['offsite_conversion', 'onsite_conversion', 'purchase', 'lead', 'complete_registration', 'add_to_cart'];
  let total = 0;
  for (const action of actions) {
    if (conversionTypes.some(t => action.action_type.includes(t))) {
      total += parseFloat(action.value || 0);
    }
  }
  if (total === 0) {
    const fallback = actions.find(a => a.action_type === 'landing_page_view') ||
                     actions.find(a => a.action_type === 'link_click');
    if (fallback) total = parseFloat(fallback.value || 0);
  }
  return total;
}

function extractConversionValue(actionValues) {
  if (!actionValues) return 0;
  const purchase = actionValues.find(a => a.action_type === 'offsite_conversion.fb_pixel_purchase' || a.action_type === 'purchase');
  return purchase ? parseFloat(purchase.value || 0) : 0;
}

function extractCostPerResult(costPerAction) {
  if (!costPerAction) return 0;
  const priority = ['offsite_conversion.fb_pixel_purchase', 'purchase', 'lead', 'complete_registration', 'landing_page_view', 'link_click'];
  for (const type of priority) {
    const found = costPerAction.find(a => a.action_type === type);
    if (found) return parseFloat(found.value || 0);
  }
  return costPerAction[0] ? parseFloat(costPerAction[0].value || 0) : 0;
}
