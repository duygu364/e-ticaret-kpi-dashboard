'use strict';

const { pool } = require('../config/database');

async function getAuditLogs(page, limit, userId, action) {
  const conditions = [];
  const params = [];
  if (userId) { conditions.push('al.user_id = ?'); params.push(userId); }
  if (action) { conditions.push('al.action = ?');  params.push(action); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const parsedLimit = Number(limit) || 50;
  const offset = (Number(page) - 1) * parsedLimit;

  const [rows] = await pool.execute(
    `SELECT al.*, u.email AS user_email FROM audit_logs al
     LEFT JOIN users u ON al.user_id = u.id
     ${where} ORDER BY al.created_at DESC LIMIT ? OFFSET ?`,
    [...params, parsedLimit, offset]
  );
  const [[{ total }]] = await pool.execute(
    `SELECT COUNT(*) AS total FROM audit_logs al ${where}`,
    params
  );

  return { rows, total };
}

async function getApiLogs(page, limit, endpoint, statusCode) {
  const conditions = [];
  const params = [];
  if (endpoint)   { conditions.push('endpoint LIKE ?');  params.push(`%${endpoint}%`); }
  if (statusCode) { conditions.push('status_code = ?');  params.push(Number(statusCode)); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const parsedLimit = Number(limit) || 50;
  const offset = (Number(page) - 1) * parsedLimit;

  const [rows] = await pool.execute(
    `SELECT * FROM api_logs ${where} ORDER BY created_at DESC LIMIT ? OFFSET ?`,
    [...params, parsedLimit, offset]
  );
  const [[{ total }]] = await pool.execute(
    `SELECT COUNT(*) AS total FROM api_logs ${where}`,
    params
  );

  return { rows, total };
}

module.exports = { getAuditLogs, getApiLogs };
