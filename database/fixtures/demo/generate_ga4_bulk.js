'use strict';

// Nisan 2025 GA4 trafik verisi üretici — çakışma kontrolü dahil
// Çalıştır: node generate_ga4_bulk.js > ga4_trafik_nisan2025_bulk.csv

const SOURCES = [
  { source: 'google',                medium: 'cpc',      channel: 'Paid Search',    weight: 22 },
  { source: 'google',                medium: 'organic',  channel: 'Organic Search', weight: 28 },
  { source: 'facebook',              medium: 'cpc',      channel: 'Paid Social',    weight: 12 },
  { source: 'instagram',             medium: 'cpc',      channel: 'Paid Social',    weight: 10 },
  { source: 'tiktok',                medium: 'cpc',      channel: 'Paid Social',    weight: 6  },
  { source: '(direct)',              medium: '(none)',   channel: 'Direct',         weight: 10 },
  { source: 'newsletter',            medium: 'email',    channel: 'Email',          weight: 5  },
  { source: 'youtube.com',           medium: 'cpc',      channel: 'Paid Video',     weight: 4  },
  { source: 'blog.sporthink.com.tr', medium: 'referral', channel: 'Referral',       weight: 3  },
];

const CAMPAIGNS = [
  'SP_Meta_YazSezonu_Prospecting',
  'SP_Meta_YazSezonu_Retargeting',
  'SP_Google_YazSezonu_Search',
  'SP_Google_YazSezonu_Display',
  'SP_Meta_AnnelerGunu',
  'SP_Google_AnnelerGunu',
  'SP_Meta_TikTok_Genclik',
  'SP_Google_Remarketing_Q2',
  '(not set)',
];

const DEVICES = ['desktop', 'mobile', 'tablet'];
const DEV_W   = [45, 46, 9];

const CITIES = [
  { city: 'Istanbul',      weight: 30 },
  { city: 'Ankara',        weight: 15 },
  { city: 'Izmir',         weight: 11 },
  { city: 'Bursa',         weight: 7  },
  { city: 'Antalya',       weight: 7  },
  { city: 'Adana',         weight: 5  },
  { city: 'Konya',         weight: 4  },
  { city: 'Gaziantep',     weight: 4  },
  { city: 'Mersin',        weight: 3  },
  { city: '(not set)',     weight: 14 },
];

const LANDING_PAGES = [
  '/', '/spor-ayakkabi', '/outdoor-ekipman', '/kamp-malzemeleri',
  '/fitness', '/indirim', '/yeni-gelenler', '/kadin-spor',
  '/erkek-spor', '/cocuk-spor', '/aksesuar', '/canta',
  '/ayakkabi-sale', '/yazlik-koleksiyon', '/fitness-ekipman',
];

const NEW_VS_RET = ['new', 'returning'];

function weightedPick(arr, weights) {
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total;
  for (let i = 0; i < arr.length; i++) {
    r -= weights[i];
    if (r <= 0) return arr[i];
  }
  return arr[arr.length - 1];
}

function rand(min, max)             { return Math.floor(Math.random() * (max - min + 1)) + min; }
function randF(min, max, dec = 4)   { return parseFloat((Math.random() * (max - min) + min).toFixed(dec)); }
function shuffle(arr)               { return arr.slice().sort(() => Math.random() - 0.5); }

function formatDate(d) {
  return `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2,'0')}${String(d.getDate()).padStart(2,'0')}`;
}

const header = [
  'date','sessionSource','sessionMedium','sessionCampaignName',
  'sessionDefaultChannelGroup','deviceCategory','city',
  'landingPagePlusQueryString','newVsReturning','sessions',
  'totalUsers','newUsers','bounceRate','averageSessionDuration',
  'screenPageViewsPerSession','engagedSessions','engagementRate',
  'userEngagementDuration','conversions','purchaseRevenue','transactions',
].join(',');

process.stdout.write(header + '\n');

let totalRows = 0;

// Her gün için deterministik kombinasyon üretimi — çakışma sıfır
for (let day = 1; day <= 30; day++) {
  const d = new Date(2025, 3, day);
  const dateInt = formatDate(d);
  const isWeekend = d.getDay() === 0 || d.getDay() === 6;
  const trafficMult = isWeekend ? 0.7 : 1.0;

  const seen = new Set();

  // Kaynak × cihaz × şehir × new_vs_returning × landing kombinasyonlarını rastgele üret
  const combos = [];
  for (const src of shuffle(SOURCES)) {
    for (const dev of shuffle(DEVICES)) {
      for (const cityObj of shuffle(CITIES)) {
        for (const nvr of shuffle(NEW_VS_RET)) {
          for (const lp of shuffle(LANDING_PAGES)) {
            const campaign = (src.medium === 'cpc' || src.medium === 'email')
              ? CAMPAIGNS[rand(0, CAMPAIGNS.length - 2)]
              : '(not set)';
            const key = `${src.source}|${src.medium}|${campaign}|${dev}|${cityObj.city}|${nvr}|${lp}`;
            if (seen.has(key)) continue;
            seen.add(key);
            combos.push({ src, campaign, dev, cityObj, nvr, lp });
            if (combos.length >= 50) break;
          }
          if (combos.length >= 50) break;
        }
        if (combos.length >= 50) break;
      }
      if (combos.length >= 50) break;
    }
    if (combos.length >= 50) break;
  }

  for (const c of combos) {
    const sessions  = rand(Math.floor(60 * trafficMult), Math.floor(420 * trafficMult));
    const totalUsers = Math.floor(sessions * randF(0.85, 0.98));
    const newUsers  = c.nvr === 'new'
      ? Math.floor(totalUsers * randF(0.55, 0.85))
      : Math.floor(totalUsers * randF(0.10, 0.30));
    const bounceRate        = randF(0.28, 0.72);
    const avgDuration       = randF(45, 320, 2);
    const pagesPerSess      = randF(1.8, 5.2, 2);
    const engagedSessions   = Math.floor(sessions * randF(0.40, 0.72));
    const engagementRate    = parseFloat((engagedSessions / sessions).toFixed(4));
    const userEngDuration   = parseFloat((avgDuration * sessions).toFixed(2));
    const conversions       = Math.random() < 0.35 ? rand(0, Math.floor(sessions * 0.04)) : 0;
    const transactions      = Math.floor(conversions * randF(0.55, 0.85));
    const purchaseRevenue   = transactions > 0 ? parseFloat((transactions * randF(280, 1850)).toFixed(2)) : 0;

    process.stdout.write([
      dateInt, c.src.source, c.src.medium, c.campaign,
      c.src.channel, c.dev, c.cityObj.city,
      c.lp, c.nvr, sessions,
      totalUsers, newUsers, bounceRate, avgDuration,
      pagesPerSess, engagedSessions, engagementRate,
      userEngDuration, conversions, purchaseRevenue, transactions,
    ].join(',') + '\n');

    totalRows++;
  }
}

process.stderr.write(`${totalRows} satır üretildi.\n`);
