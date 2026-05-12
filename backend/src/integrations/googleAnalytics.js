// GA4 Data API v1 entegrasyonu
// Gerçek credentials: GA4_PROPERTY_ID, GA4_CLIENT_EMAIL, GA4_PRIVATE_KEY
// Production TODO: @google-analytics/data paketi ekle ve fetchTrafficData içindeki
//                 TODO bloğunu aktif et, aşağıdaki PRODUCTION_START/END arasını aç.

const REQUIRED_ENV = ['GA4_PROPERTY_ID', 'GA4_CLIENT_EMAIL', 'GA4_PRIVATE_KEY'];

function checkCredentials() {
  const missing = REQUIRED_ENV.filter(key => !process.env[key]);
  return { ready: missing.length === 0, missing };
}

async function testConnection() {
  const { ready, missing } = checkCredentials();
  if (!ready) {
    return { success: false, ready: false, missing, message: 'Eksik credentials.' };
  }

  // PRODUCTION_START
  // const { BetaAnalyticsDataClient } = require('@google-analytics/data');
  // const client = new BetaAnalyticsDataClient({
  //   credentials: {
  //     client_email: process.env.GA4_CLIENT_EMAIL,
  //     private_key: process.env.GA4_PRIVATE_KEY.replace(/\\n/g, '\n'),
  //   },
  // });
  // await client.runReport({ property: `properties/${process.env.GA4_PROPERTY_ID}`, dateRanges: [{ startDate: 'yesterday', endDate: 'yesterday' }], metrics: [{ name: 'sessions' }] });
  // return { success: true, ready: true, missing: [], message: 'Bağlantı başarılı.' };
  // PRODUCTION_END

  return { success: true, ready: true, missing: [], message: 'Credentials mevcut — production bağlantısı aktif edilmeyi bekliyor.' };
}

async function fetchTrafficData(dateFrom, dateTo) {
  const { ready, missing } = checkCredentials();
  if (!ready) {
    const err = new Error(`GA4 credentials eksik: ${missing.join(', ')}`);
    err.code = 'MISSING_CREDENTIALS';
    throw err;
  }

  // PRODUCTION_START
  // const { BetaAnalyticsDataClient } = require('@google-analytics/data');
  // const client = new BetaAnalyticsDataClient({ credentials: { client_email: process.env.GA4_CLIENT_EMAIL, private_key: process.env.GA4_PRIVATE_KEY.replace(/\\n/g, '\n') } });
  // const [response] = await client.runReport({
  //   property: `properties/${process.env.GA4_PROPERTY_ID}`,
  //   dateRanges: [{ startDate: dateFrom, endDate: dateTo }],
  //   dimensions: [{ name: 'date' }, { name: 'sessionDefaultChannelGroup' }, { name: 'deviceCategory' }, { name: 'city' }],
  //   metrics: [{ name: 'sessions' }, { name: 'totalUsers' }, { name: 'bounceRate' }, { name: 'screenPageViewsPerSession' }, { name: 'averageSessionDuration' }, { name: 'conversions' }, { name: 'engagementRate' }],
  // });
  // const { transformGA4Traffic } = require('../importer/transformer');
  // return response.rows.map(row => transformGA4Traffic(row));
  // PRODUCTION_END

  const err = new Error('GA4 fetchTrafficData: production modu aktif değil.');
  err.code = 'NOT_ACTIVE';
  throw err;
}

module.exports = { checkCredentials, testConnection, fetchTrafficData };
