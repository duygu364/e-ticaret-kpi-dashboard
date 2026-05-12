'use strict';

const { pool } = require('../config/database');

async function getAllViews(userId) {
  const [rows] = await pool.execute(
    'SELECT * FROM saved_views WHERE user_id = ? ORDER BY is_default DESC, updated_at DESC',
    [userId]
  );
  return rows;
}

async function getViewById(id, userId) {
  const [[view]] = await pool.execute(
    'SELECT * FROM saved_views WHERE id = ? AND user_id = ?',
    [id, userId]
  );
  return view;
}

async function createView(userId, name, description, layout, filters, isDefault) {
  if (isDefault) {
    await pool.execute(
      'UPDATE saved_views SET is_default = 0 WHERE user_id = ?',
      [userId]
    );
  }
  const [result] = await pool.execute(
    'INSERT INTO saved_views (user_id, name, description, layout, filters, is_default) VALUES (?, ?, ?, ?, ?, ?)',
    [userId, name, description || null, JSON.stringify(layout), filters ? JSON.stringify(filters) : null, isDefault ? 1 : 0]
  );
  return result.insertId;
}

async function updateView(id, userId, fields) {
  const setClauses = [];
  const params = [];
  if (fields.name !== undefined)        { setClauses.push('name = ?');        params.push(fields.name); }
  if (fields.description !== undefined) { setClauses.push('description = ?'); params.push(fields.description); }
  if (fields.layout !== undefined)      { setClauses.push('layout = ?');      params.push(JSON.stringify(fields.layout)); }
  if (fields.filters !== undefined)     { setClauses.push('filters = ?');     params.push(JSON.stringify(fields.filters)); }
  if (fields.is_default !== undefined) {
    if (fields.is_default) {
      await pool.execute('UPDATE saved_views SET is_default = 0 WHERE user_id = ?', [userId]);
    }
    setClauses.push('is_default = ?');
    params.push(fields.is_default ? 1 : 0);
  }
  if (setClauses.length === 0) return 0;

  params.push(id);
  const [result] = await pool.execute(
    `UPDATE saved_views SET ${setClauses.join(', ')} WHERE id = ?`,
    params
  );
  return result.affectedRows;
}

async function deleteView(id, userId) {
  const [result] = await pool.execute(
    'DELETE FROM saved_views WHERE id = ? AND user_id = ?',
    [id, userId]
  );
  return result.affectedRows;
}

module.exports = { getAllViews, getViewById, createView, updateView, deleteView };
