'use strict';

const { pool } = require('../config/database');

// SQL injection koruması: sadece bu tablolara erişim açık
const ALLOWED_TABLES = new Set([
  'kpi_daily_traffic', 'kpi_daily_ads', 'kpi_daily_sales',
  'agg_channel_performance', 'agg_campaign_performance',
  'agg_product_performance', 'agg_cohort_retention',
]);

// Her tablo için desteklenen ek filtreler ve ilgili DB sütun adları
const TABLE_FILTERS = {
  kpi_daily_traffic:       { channel: 'channel_group', device: null },
  kpi_daily_ads:           { platform: 'platform' },
  agg_channel_performance: { channel: 'channel_group' },
  agg_campaign_performance:{ platform: 'platform' },
  agg_product_performance: { brand: 'brand', category: 'category' },
};

async function getTableData(tableName, dateFrom, dateTo, filters = {}) {
  if (!tableName || !ALLOWED_TABLES.has(tableName)) {
    const err = new Error(`Geçerli tablo adları: ${[...ALLOWED_TABLES].join(', ')}`);
    err.code = 'INVALID_TABLE';
    throw err;
  }

  const isCohort = tableName.startsWith('agg_cohort');
  const dateField = isCohort ? 'cohort_month' : 'date';
  const conditions = [];
  const params = [];

  // cohort_month YYYY-MM formatında — date_from/date_to'yu aynı formata kırp
  const normalizeDate = (d) => (isCohort && d) ? d.slice(0, 7) : d;
  if (dateFrom) { conditions.push(`${dateField} >= ?`); params.push(normalizeDate(dateFrom)); }
  if (dateTo)   { conditions.push(`${dateField} <= ?`); params.push(normalizeDate(dateTo)); }

  // Tablo bazlı ek filtreler
  const tableFilterMap = TABLE_FILTERS[tableName] || {};
  const filterKeys = ['channel', 'platform', 'brand', 'category'];
  for (const key of filterKeys) {
    const col = tableFilterMap[key];
    if (col && filters[key]) {
      conditions.push(`${col} = ?`);
      params.push(filters[key]);
    }
  }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  // tablo adı ALLOWED_TABLES ile doğrulandı — injection güvenli
  const [rows] = await pool.execute(`SELECT * FROM ${tableName} ${where} LIMIT 50000`, params);
  return rows;
}

module.exports = { getTableData, ALLOWED_TABLES };
