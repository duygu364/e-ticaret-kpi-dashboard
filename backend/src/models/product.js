'use strict';

const { pool } = require('../config/database');

async function findAll({ category, brand, gender, isActive, page = 1, limit = 20 } = {}) {
  const conditions = [];
  const params = [];
  if (category  !== undefined) { conditions.push('category = ?');  params.push(category); }
  if (brand     !== undefined) { conditions.push('brand = ?');     params.push(brand); }
  if (gender    !== undefined) { conditions.push('gender = ?');    params.push(gender); }
  if (isActive  !== undefined) { conditions.push('is_active = ?'); params.push(isActive ? 1 : 0); }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const offset = (page - 1) * limit;

  const [rows] = await pool.execute(`SELECT * FROM products ${where} LIMIT ? OFFSET ?`, [...params, limit, offset]);
  const [[{ total }]] = await pool.execute(`SELECT COUNT(*) AS total FROM products ${where}`, params);
  return { rows, total };
}

async function findBySku(sku) {
  const [[row]] = await pool.execute('SELECT * FROM products WHERE sku = ?', [sku]);
  return row || null;
}

async function findCategories() {
  const [rows] = await pool.execute('SELECT DISTINCT category FROM products ORDER BY category');
  return rows.map(r => r.category);
}

async function create(data) {
  const { sku, productName, category, subCategory, brand, gender, price, costPrice, stockQuantity, isActive, createdAt, color, sizeRange } = data;
  await pool.execute(
    'INSERT INTO products (sku, product_name, category, sub_category, brand, gender, price, cost_price, stock_quantity, is_active, created_at, color, size_range) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    [sku, productName, category, subCategory, brand, gender, price, costPrice, stockQuantity ?? 0, isActive ? 1 : 0, createdAt, color, sizeRange]
  );
  return sku;
}

// ---- agg_product_performance sorguları ----

const SORT_WHITELIST = ['revenue', 'orders_count', 'items_purchased', 'items_viewed', 'items_added_to_cart', 'purchase_rate', 'cart_to_view_rate'];

async function getPerformance({ date_from, date_to, brand, category, sort_by = 'revenue', limit = 50 } = {}) {
  const safeSort = SORT_WHITELIST.includes(sort_by) ? sort_by : 'revenue';
  const safeLimit = Math.min(Math.max(1, Number(limit) || 50), 200);
  const conditions = [];
  const params = [];

  if (date_from) { conditions.push('date >= ?');    params.push(date_from); }
  if (date_to)   { conditions.push('date <= ?');    params.push(date_to); }
  if (brand)     { conditions.push('brand = ?');    params.push(brand); }
  if (category)  { conditions.push('category = ?'); params.push(category); }

  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const sql = `
    SELECT
      item_id,
      product_name,
      category,
      brand,
      SUM(item_list_views)      AS item_list_views,
      SUM(item_list_clicks)     AS item_list_clicks,
      SUM(items_viewed)         AS items_viewed,
      SUM(items_added_to_cart)  AS items_added_to_cart,
      SUM(items_purchased)      AS items_purchased,
      SUM(orders_count)         AS orders_count,
      SUM(revenue)              AS revenue,
      CASE WHEN SUM(items_viewed) > 0
           THEN SUM(items_added_to_cart) / SUM(items_viewed) ELSE 0 END AS cart_to_view_rate,
      CASE WHEN SUM(items_viewed) > 0
           THEN SUM(items_purchased)    / SUM(items_viewed) ELSE 0 END AS purchase_rate
    FROM agg_product_performance
    ${where}
    GROUP BY item_id, product_name, category, brand
    ORDER BY ${safeSort} DESC
    LIMIT ${safeLimit}
  `;
  const [rows] = await pool.execute(sql, params);
  return rows;
}

async function getBrands({ date_from, date_to } = {}) {
  const conditions = [];
  const params = [];
  if (date_from) { conditions.push('date >= ?'); params.push(date_from); }
  if (date_to)   { conditions.push('date <= ?'); params.push(date_to); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const sql = `
    SELECT
      brand,
      SUM(items_purchased)     AS items_purchased,
      SUM(orders_count)        AS orders_count,
      SUM(revenue)             AS revenue,
      COUNT(DISTINCT item_id)  AS product_count
    FROM agg_product_performance
    ${where}
    GROUP BY brand
    ORDER BY revenue DESC
  `;
  const [rows] = await pool.execute(sql, params);
  return rows;
}

async function getBrandList() {
  const [rows] = await pool.execute(
    'SELECT DISTINCT brand FROM agg_product_performance ORDER BY brand'
  );
  return rows.map(r => r.brand);
}

module.exports = { findAll, findBySku, findCategories, create, getPerformance, getBrands, getBrandList };
