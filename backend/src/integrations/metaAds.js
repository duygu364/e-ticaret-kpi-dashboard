// Meta (Facebook) Ads API entegrasyonu
// Gereken credentials: META_APP_ID, META_APP_SECRET, META_ACCESS_TOKEN, META_AD_ACCOUNT_ID
// Production TODO: node-fetch veya axios ile Meta Graph API çağrısı ekle.
// UYARI: Meta Access Token her 60 günde bir yenilenmeli.
//         Long-lived token alındıktan sonra yenileme hatırlatıcısı kurulmalı.

const REQUIRED_ENV = [
  'META_APP_ID',
  'META_APP_SECRET',
  'META_ACCESS_TOKEN',
  'META_AD_ACCOUNT_ID',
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
  // const response = await fetch(
  //   `https://graph.facebook.com/v19.0/me?access_token=${process.env.META_ACCESS_TOKEN}`
  // );
  // const data = await response.json();
  // if (data.error) throw new Error(data.error.message);
  // return { success: true, ready: true, missing: [], message: `Bağlantı başarılı. Hesap: ${data.name}` };
  // PRODUCTION_END

  return { success: true, ready: true, missing: [], message: 'Credentials mevcut — production bağlantısı aktif edilmeyi bekliyor.' };
}

async function fetchAdsData(dateFrom, dateTo) {
  const { ready, missing } = checkCredentials();
  if (!ready) {
    const err = new Error(`Meta Ads credentials eksik: ${missing.join(', ')}`);
    err.code = 'MISSING_CREDENTIALS';
    throw err;
  }

  // PRODUCTION_START
  // const fields = 'campaign_name,date_start,spend,impressions,clicks,ctr,reach,frequency,actions';
  // const url = `https://graph.facebook.com/v19.0/act_${process.env.META_AD_ACCOUNT_ID}/insights?fields=${fields}&time_range={"since":"${dateFrom}","until":"${dateTo}"}&level=campaign&access_token=${process.env.META_ACCESS_TOKEN}`;
  // const response = await fetch(url);
  // const data = await response.json();
  // if (data.error) throw new Error(data.error.message);
  // Not: Meta CTR yüzde formatında gelir → ÷ 100 (transformer.js kuralı)
  // const { transformMetaAds } = require('../importer/transformer');
  // return data.data.map(row => transformMetaAds(row));
  // PRODUCTION_END

  const err = new Error('Meta Ads fetchAdsData: production modu aktif değil.');
  err.code = 'NOT_ACTIVE';
  throw err;
}

module.exports = { checkCredentials, testConnection, fetchAdsData };
