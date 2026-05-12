'use strict';

const { pool } = require('../config/database');

async function findAll({ platform, status, page = 1, limit = 20 } = {}) {
  const conditions = [];
  const params = [];
  if (platform !== undefined) { conditions.push('platform = ?'); params.push(platform); }
  if (status   !== undefined) { conditions.push('status = ?');   params.push(status); }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const offset = (page - 1) * limit;

  const [rows] = await pool.execute(`SELECT * FROM campaigns ${where} ORDER BY start_date DESC LIMIT ? OFFSET ?`, [...params, limit, offset]);
  const [[{ total }]] = await pool.execute(`SELECT COUNT(*) AS total FROM campaigns ${where}`, params);
  return { rows, total };
}

async function findByName(campaignName) {
  const [[row]] = await pool.execute('SELECT * FROM campaigns WHERE campaign_name = ?', [campaignName]);
  return row || null;
}

async function findNames() {
  const [rows] = await pool.execute('SELECT campaign_name, platform FROM campaigns ORDER BY campaign_name');
  return rows;
}

async function getProductsByCampaign({ campaignName, date_from, date_to } = {}) {
  const conditions = [
    'o.campaign_name = ?',
    'o.order_status IN (\'completed\', \'shipped\')',
    'o.campaign_name IS NOT NULL',
  ];
  const params = [campaignName];

  if (date_from) { conditions.push('o.order_date >= ?'); params.push(date_from); }
  if (date_to)   { conditions.push('o.order_date <= ?'); params.push(date_to); }

  const sql = `
    SELECT
      oi.item_id,
      oi.item_name,
      oi.item_brand,
      oi.item_category,
      SUM(oi.quantity)                    AS total_quantity,
      COUNT(DISTINCT oi.order_id)         AS orders_count,
      SUM(oi.line_total - oi.discount_amount - oi.refund_amount) AS net_revenue
    FROM order_items oi
    JOIN orders o ON o.order_id = oi.order_id
    WHERE ${conditions.join(' AND ')}
    GROUP BY oi.item_id, oi.item_name, oi.item_brand, oi.item_category
    ORDER BY net_revenue DESC
  `;
  const [rows] = await pool.execute(sql, params);
  return rows;
}

module.exports = { findAll, findByName, findNames, getProductsByCampaign };
