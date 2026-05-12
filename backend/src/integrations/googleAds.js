// Google Ads API entegrasyonu
// Gereken credentials: GOOGLE_ADS_CLIENT_ID, GOOGLE_ADS_CLIENT_SECRET,
//                      GOOGLE_ADS_DEVELOPER_TOKEN, GOOGLE_ADS_REFRESH_TOKEN,
//                      GOOGLE_ADS_CUSTOMER_ID
// Production TODO: google-ads-api paketi ekle ve fetchAdsData içindeki
//                 TODO bloğunu aktif et.

const REQUIRED_ENV = [
  'GOOGLE_ADS_CLIENT_ID',
  'GOOGLE_ADS_CLIENT_SECRET',
  'GOOGLE_ADS_DEVELOPER_TOKEN',
  'GOOGLE_ADS_REFRESH_TOKEN',
  'GOOGLE_ADS_CUSTOMER_ID',
];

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
  // const { GoogleAdsApi } = require('google-ads-api');
  // const client = new GoogleAdsApi({ client_id: process.env.GOOGLE_ADS_CLIENT_ID, client_secret: process.env.GOOGLE_ADS_CLIENT_SECRET, developer_token: process.env.GOOGLE_ADS_DEVELOPER_TOKEN });
  // const customer = client.Customer({ customer_id: process.env.GOOGLE_ADS_CUSTOMER_ID, refresh_token: process.env.GOOGLE_ADS_REFRESH_TOKEN });
  // await customer.query('SELECT campaign.id FROM campaign LIMIT 1');
  // return { success: true, ready: true, missing: [], message: 'Bağlantı başarılı.' };
  // PRODUCTION_END

  return { success: true, ready: true, missing: [], message: 'Credentials mevcut — production bağlantısı aktif edilmeyi bekliyor.' };
}

async function fetchAdsData(dateFrom, dateTo) {
  const { ready, missing } = checkCredentials();
  if (!ready) {
    const err = new Error(`Google Ads credentials eksik: ${missing.join(', ')}`);
    err.code = 'MISSING_CREDENTIALS';
    throw err;
  }

  // PRODUCTION_START
  // const { GoogleAdsApi } = require('google-ads-api');
  // const client = new GoogleAdsApi({ client_id: process.env.GOOGLE_ADS_CLIENT_ID, client_secret: process.env.GOOGLE_ADS_CLIENT_SECRET, developer_token: process.env.GOOGLE_ADS_DEVELOPER_TOKEN });
  // const customer = client.Customer({ customer_id: process.env.GOOGLE_ADS_CUSTOMER_ID, refresh_token: process.env.GOOGLE_ADS_REFRESH_TOKEN });
  // const rows = await customer.query(`SELECT segments.date, campaign.name, metrics.cost_micros, metrics.impressions, metrics.clicks, metrics.ctr, metrics.average_cpc FROM campaign WHERE segments.date BETWEEN '${dateFrom}' AND '${dateTo}'`);
  // Not: cost_micros → ÷ 1.000.000 (transformer.js kuralı)
  // const { transformGoogleAds } = require('../importer/transformer');
  // return rows.map(row => transformGoogleAds(row));
  // PRODUCTION_END

  const err = new Error('Google Ads fetchAdsData: production modu aktif değil.');
  err.code = 'NOT_ACTIVE';
  throw err;
}

module.exports = { checkCredentials, testConnection, fetchAdsData };
