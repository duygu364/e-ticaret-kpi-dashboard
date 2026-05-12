'use strict';

const { pool } = require('../config/database');

async function getAllSegments() {
  const [rows] = await pool.execute(
    'SELECT * FROM segments WHERE is_active = 1 ORDER BY created_at DESC'
  );
  return rows;
}

async function getSegmentById(id) {
  const [[segment]] = await pool.execute(
    'SELECT * FROM segments WHERE id = ? AND is_active = 1',
    [id]
  );
  return segment;
}

async function createSegment(userId, name, description, rules) {
  const [result] = await pool.execute(
    'INSERT INTO segments (created_by, name, description, rules) VALUES (?, ?, ?, ?)',
    [userId, name, description || null, JSON.stringify(rules)]
  );
  return result.insertId;
}

async function updateSegment(id, fields) {
  const setClauses = [];
  const params = [];
  if (fields.name !== undefined)        { setClauses.push('name = ?');        params.push(fields.name); }
  if (fields.description !== undefined) { setClauses.push('description = ?'); params.push(fields.description); }
  if (fields.rules !== undefined)       { setClauses.push('rules = ?');       params.push(JSON.stringify(fields.rules)); }
  if (setClauses.length === 0) return 0;

  params.push(id);
  const [result] = await pool.execute(
    `UPDATE segments SET ${setClauses.join(', ')} WHERE id = ?`,
    params
  );
  return result.affectedRows;
}

async function deleteSegment(id) {
  const [result] = await pool.execute(
    'UPDATE segments SET is_active = 0 WHERE id = ? AND is_active = 1',
    [id]
  );
  return result.affectedRows;
}

function buildSegmentWhere(rules) {
  const conditions = [];
  const params = [];
  let needsCustomerJoin = false;

  if (rules.channel)  { conditions.push('o.channel = ?');       params.push(rules.channel); }
  if (rules.campaign) { conditions.push('o.campaign_name = ?'); params.push(rules.campaign); }

  if (rules.city || rules.age_group || rules.gender) needsCustomerJoin = true;
  if (rules.city)      { conditions.push('c.city = ?');      params.push(rules.city); }
  if (rules.age_group) { conditions.push('c.age_group = ?'); params.push(rules.age_group); }
  if (rules.gender)    { conditions.push('c.gender = ?');    params.push(rules.gender); }

  if (rules.category) {
    conditions.push('o.order_id IN (SELECT DISTINCT oi.order_id FROM order_items oi WHERE oi.item_category = ?)');
    params.push(rules.category);
  }
  if (rules.brand) {
    conditions.push('o.order_id IN (SELECT DISTINCT oi.order_id FROM order_items oi WHERE oi.item_brand = ?)');
    params.push(rules.brand);
  }

  const havingClauses = [];
  const havingParams = [];
  if (rules.min_orders)      { havingClauses.push('COUNT(o2.order_id) >= ?');                                   havingParams.push(Number(rules.min_orders)); }
  if (rules.min_spend)       { havingClauses.push('SUM(o2.net_revenue) >= ?');                                  havingParams.push(Number(rules.min_spend)); }
  if (rules.last_order_days) { havingClauses.push('MAX(o2.order_date) >= DATE_SUB(CURDATE(), INTERVAL ? DAY)'); havingParams.push(Number(rules.last_order_days)); }

  if (havingClauses.length > 0) {
    conditions.push(
      `o.customer_id IN (
        SELECT o2.customer_id FROM orders o2
        WHERE o2.order_status IN ('completed', 'shipped')
        GROUP BY o2.customer_id
        HAVING ${havingClauses.join(' AND ')}
      )`
    );
    params.push(...havingParams);
  }

  const join = needsCustomerJoin ? 'LEFT JOIN customers c ON o.customer_id = c.customer_id' : '';
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  return { join, where, params };
}

async function previewSegment(rules) {
  const { join, where, params } = buildSegmentWhere(rules);
  const [[counts]] = await pool.execute(
    `SELECT COUNT(DISTINCT o.order_id) AS matching_orders,
            COUNT(DISTINCT o.customer_id) AS matching_customers
     FROM orders o ${join} ${where}`,
    params
  );
  return counts;
}

async function getSegmentAnalytics(rules) {
  const { join, where, params } = buildSegmentWhere(rules);

  const [[summary]] = await pool.execute(
    `SELECT COUNT(DISTINCT o.order_id)   AS total_orders,
            COUNT(DISTINCT o.customer_id) AS total_customers,
            COALESCE(SUM(o.net_revenue), 0) AS total_revenue,
            COALESCE(SUM(o.net_revenue) / NULLIF(COUNT(DISTINCT o.order_id), 0), 0) AS aov
     FROM orders o ${join} ${where}`,
    params
  );

  const [categories] = await pool.execute(
    `SELECT oi.item_category AS category, SUM(oi.quantity) AS qty, SUM(oi.line_total) AS revenue
     FROM orders o ${join}
     JOIN order_items oi ON o.order_id = oi.order_id
     ${where}
     GROUP BY oi.item_category
     ORDER BY revenue DESC
     LIMIT 3`,
    params
  );

  const [channels] = await pool.execute(
    `SELECT o.channel,
            COUNT(DISTINCT o.order_id) AS order_count,
            SUM(o.net_revenue) AS revenue
     FROM orders o ${join} ${where}
     GROUP BY o.channel
     ORDER BY revenue DESC`,
    params
  );

  const totalOrders = Number(summary.total_orders) || 0;
  const channelDist = channels.map(r => ({
    channel: r.channel,
    order_count: Number(r.order_count),
    revenue: Number(r.revenue),
    pct: totalOrders > 0 ? Math.round((Number(r.order_count) / totalOrders) * 100) : 0,
  }));

  return {
    total_customers: Number(summary.total_customers),
    total_orders:    Number(summary.total_orders),
    total_revenue:   Number(summary.total_revenue),
    aov:             Number(summary.aov),
    top_categories:  categories.map(r => ({ category: r.category, revenue: Number(r.revenue) })),
    channel_distribution: channelDist,
  };
}

module.exports = { getAllSegments, getSegmentById, createSegment, updateSegment, deleteSegment, previewSegment, getSegmentAnalytics };
