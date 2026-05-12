'use strict';

const { pool } = require('../config/database');

async function findAll({ userId, page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  const [[{ total }]] = await pool.query(
    'SELECT COUNT(*) AS total FROM notifications WHERE user_id = ? OR user_id IS NULL',
    [userId]
  );
  const [rows] = await pool.query(
    'SELECT id, user_id, title, body, type, is_read, link, created_at FROM notifications WHERE user_id = ? OR user_id IS NULL ORDER BY created_at DESC LIMIT ? OFFSET ?',
    [userId, limit, offset]
  );
  
  const [[{ unread_count }]] = await pool.query(
    'SELECT COUNT(*) AS unread_count FROM notifications WHERE (user_id = ? OR user_id IS NULL) AND is_read = 0',
    [userId]
  );

  return { rows, total, unreadCount: unread_count };
}

async function create({ userId = null, title, body, type = 'info', link = null }) {
  const [result] = await pool.execute(
    'INSERT INTO notifications (user_id, title, body, type, link) VALUES (?, ?, ?, ?, ?)',
    [userId, title, body, type, link]
  );
  return result.insertId;
}

async function markAsRead(id, userId) {
  await pool.execute(
    'UPDATE notifications SET is_read = 1 WHERE id = ? AND (user_id = ? OR user_id IS NULL)',
    [id, userId]
  );
}

async function markAllAsRead(userId) {
  await pool.execute(
    'UPDATE notifications SET is_read = 1 WHERE (user_id = ? OR user_id IS NULL) AND is_read = 0',
    [userId]
  );
}

module.exports = {
  findAll,
  create,
  markAsRead,
  markAllAsRead
};
