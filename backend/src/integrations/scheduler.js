// Otomatik senkronizasyon scheduler'ı — her gece 02:00 Europe/Istanbul
// Production'da app.js'te şu çağrı açılır:
//   const { startScheduler } = require('./src/integrations/scheduler');
//   startScheduler();
// Şu an app.js'e eklenmedi — sadece bu dosya hazır durumda.

const cron = require('node-cron');
const { runAllKpi } = require('../kpi/runner');
const ga4 = require('./googleAnalytics');
const googleAds = require('./googleAds');
const metaAds = require('./metaAds');

function yesterday() {
  const d = new Date();
  d.setDate(d.getDate() - 1);
  return d.toISOString().slice(0, 10);
}

async function syncAllPlatforms() {
  const date = yesterday();
  const results = { date, platforms: {} };

  for (const [name, integration] of [
    ['ga4', ga4],
    ['googleAds', googleAds],
    ['metaAds', metaAds],
  ]) {
    try {
      const { ready, missing } = integration.checkCredentials();
      if (!ready) {
        results.platforms[name] = { skipped: true, reason: `Eksik credentials: ${missing.join(', ')}` };
        continue;
      }
      await (name === 'ga4'
        ? integration.fetchTrafficData(date, date)
        : integration.fetchAdsData(date, date));
      results.platforms[name] = { success: true };
    } catch (err) {
      results.platforms[name] = { success: false, error: err.message };
    }
  }

  try {
    await runAllKpi();
    results.kpiRunner = 'completed';
  } catch (err) {
    results.kpiRunner = `error: ${err.message}`;
  }

  console.log('[Scheduler] syncAllPlatforms tamamlandı:', JSON.stringify(results));
  return results;
}

function startScheduler() {
  // Her gece 02:00 Europe/Istanbul
  cron.schedule('0 2 * * *', async () => {
    console.log('[Scheduler] Gece sync başladı:', new Date().toISOString());
    await syncAllPlatforms();
  }, { timezone: 'Europe/Istanbul' });

  console.log('[Scheduler] Başlatıldı — her gece 02:00 Europe/Istanbul sync çalışır.');
}

module.exports = { startScheduler, syncAllPlatforms };
