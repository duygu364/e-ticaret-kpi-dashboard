/**
 * Merkezi kanal renk haritası.
 * Tüm sayfalar (Dashboard, Channels, Traffic) buradan import eder.
 *
 * Semantik hiyerarşi:
 *   Grup 1 — Ücretli (Paid)    → Mavi ailesi   #1A4D8F · #2E7EC1 · #7BBCDE
 *   Grup 2 — Organik (Organic) → Yeşil ailesi  #1A7A52 · #2EAA72 · #5CC4A4
 *   Grup 3 — Diğer/Tutundurma  → Nötr ailesi   #7A8FA0 · #AAC0CC · #C0B0CC
 */

const CHANNEL_COLOR_MAP = [
  // Ücretli kanallar — mavi hiyerarşisi (hacim sırasıyla koyudan açığa)
  { keys: ['paid search', 'google', 'cpc'],                 color: '#1A4D8F', cls: 'chtag-paid-search'   }, // Koyu mavi — en yüksek hacim
  { keys: ['paid social', 'meta', 'facebook'],              color: '#2E7EC1', cls: 'chtag-paid-social'   }, // Orta mavi
  { keys: ['paid video', 'youtube'],                        color: '#7BBCDE', cls: 'chtag-paid-video'    }, // Açık mavi — en düşük hacim

  // Organik kanallar — yeşil/teal hiyerarşisi
  { keys: ['organic search'],                               color: '#1A7A52', cls: 'chtag-organic-search' }, // Koyu yeşil
  { keys: ['organic social'],                               color: '#2EAA72', cls: 'chtag-organic-social' }, // Orta yeşil
  { keys: ['organic video'],                                color: '#3DBD85', cls: 'chtag-organic-video'  }, // Açık yeşil
  { keys: ['organic'],                                      color: '#1A7A52', cls: 'chtag-organic'        }, // Fallback → koyu yeşil

  // Destek/tutundurma kanallar — nötr aile (geri çekilmiş)
  { keys: ['direct', 'doğrudan'],                           color: '#7A8FA0', cls: 'chtag-direct'        }, // Muted slate
  { keys: ['referral'],                                     color: '#AAC0CC', cls: 'chtag-referral'      }, // Açık gri-mavi
  { keys: ['email', 'e-posta'],                             color: '#C0B0CC', cls: 'chtag-email'         }, // Pastel lavanta
  { keys: ['display'],                                      color: '#AAC0CC', cls: 'chtag-display'       }, // Referral ile aynı nötr aile
  { keys: ['affiliate'],                                    color: '#C0B0CC', cls: 'chtag-affiliate'     }, // Email ile aynı nötr aile
];

// Bilinmeyen kanal için fallback
const UNKNOWN_CHANNEL = { color: '#A1A1AA', cls: 'chtag-unknown' };

/**
 * Kanal adına göre renk ve CSS sınıfı döndürür.
 * @param {string} channelGroup - Kanal grubu adı
 * @returns {{ color: string, cls: string }}
 */
export function resolveChannelColor(channelGroup) {
  const g = (channelGroup || '').toLowerCase();
  return CHANNEL_COLOR_MAP.find(e => e.keys.some(k => g.includes(k))) ?? UNKNOWN_CHANNEL;
}

/** Kanal adından hex renk döndürür */
export function getChannelColor(channelGroup) {
  return resolveChannelColor(channelGroup).color;
}

/** Kanal adından CSS class döndürür */
export function getChannelClass(channelGroup) {
  return resolveChannelColor(channelGroup).cls;
}

/**
 * N adet genel amaçlı grafik rengi.
 * DonutChart, BarChart için fallback palette.
 * Kanal renkleriyle aynı semantik mantık: Paid mavi → Organic yeşil → Nötr gri.
 */
export const CHART_PALETTE = [
  '#2E7EC1', // orta mavi    (paid)
  '#2EAA72', // orta yeşil   (organic)
  '#7A8FA0', // muted slate  (nötr)
  '#1A4D8F', // koyu mavi
  '#1A7A52', // koyu yeşil
  '#AAC0CC', // açık gri-mavi
  '#7BBCDE', // açık mavi
  '#3DBD85', // açık yeşil  (organic video)
  '#C0B0CC', // pastel lavanta
];
