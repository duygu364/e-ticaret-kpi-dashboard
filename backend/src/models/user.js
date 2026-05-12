'use strict';

const { pool } = require('../config/database');

async function findAll({ page = 1, limit = 20 } = {}) {
  const offset = (page - 1) * limit;
  const [[{ total }]] = await pool.query('SELECT COUNT(*) AS total FROM users');
  const [rows] = await pool.query(
    'SELECT id, email, full_name, role, status, is_active, last_login_at, created_at, updated_at FROM users ORDER BY created_at DESC LIMIT ? OFFSET ?',
    [limit, offset]
  );
  return { rows, total };
}

async function findById(id) {
  const [[row]] = await pool.query(
    'SELECT id, email, full_name, first_name, last_name, phone, job_title, role, status, is_active, last_login_at, created_at, updated_at FROM users WHERE id = ?',
    [id]
  );
  return row || null;
}

async function findByEmail(email) {
  const [[row]] = await pool.query(
    'SELECT id, email, password_hash, full_name, role, status, is_active, last_login_at FROM users WHERE email = ?',
    [email]
  );
  return row || null;
}

async function create({ email, passwordHash, fullName, role = 'viewer', status = 'active' }) {
  const [result] = await pool.execute(
    'INSERT INTO users (email, password_hash, full_name, role, status) VALUES (?, ?, ?, ?, ?)',
    [email, passwordHash || null, fullName, role, status]
  );
  return result.insertId;
}

async function updateLastLogin(id) {
  await pool.execute('UPDATE users SET last_login_at = NOW() WHERE id = ?', [id]);
}

async function update(id, data) {
  const fields = [];
  const values = [];
  if (data.fullName  !== undefined) { fields.push('full_name = ?');  values.push(data.fullName); }
  if (data.firstName !== undefined) { fields.push('first_name = ?'); values.push(data.firstName || null); }
  if (data.lastName  !== undefined) { fields.push('last_name = ?');  values.push(data.lastName  || null); }
  if (data.phone     !== undefined) { fields.push('phone = ?');      values.push(data.phone     || null); }
  if (data.jobTitle  !== undefined) { fields.push('job_title = ?');  values.push(data.jobTitle  || null); }
  if (data.role      !== undefined) { fields.push('role = ?');       values.push(data.role); }
  if (data.isActive  !== undefined) { fields.push('is_active = ?');  values.push(data.isActive ? 1 : 0); }
  if (data.status    !== undefined) { fields.push('status = ?');     values.push(data.status); }
  if (!fields.length) return;
  values.push(id);
  await pool.execute(`UPDATE users SET ${fields.join(', ')} WHERE id = ?`, values);
}

async function updatePassword(id, passwordHash) {
  await pool.execute('UPDATE users SET password_hash = ?, status = "active" WHERE id = ?', [passwordHash, id]);
}

async function createPasswordResetToken(userId, token, expiresAt) {
  await pool.execute(
    'INSERT INTO password_reset_tokens (user_id, token, expires_at) VALUES (?, ?, ?)',
    [userId, token, expiresAt]
  );
}

async function findToken(token) {
  const [[row]] = await pool.query(
    'SELECT user_id, expires_at FROM password_reset_tokens WHERE token = ?',
    [token]
  );
  return row || null;
}

async function deleteToken(token) {
  await pool.execute('DELETE FROM password_reset_tokens WHERE token = ?', [token]);
}



async function deleteUser(id) {
  const connection = await pool.getConnection();
  try {
    await connection.beginTransaction();
    // 1. Önce şifre tokenlarını temizle
    await connection.execute('DELETE FROM password_reset_tokens WHERE user_id = ?', [id]);
    // 2. Denetim loglarını temizle (veritabanı NOT NULL şartı koştuğu için siliyoruz)
    await connection.execute('DELETE FROM audit_logs WHERE user_id = ?', [id]);
    // 3. Kullanıcıyı sil
    await connection.execute('DELETE FROM users WHERE id = ?', [id]);
    
    await connection.commit();
  } catch (err) {
    await connection.rollback();
    throw err;
  } finally {
    connection.release();
  }
}

module.exports = {
  findAll, findById, findByEmail, create, updateLastLogin, update,
  updatePassword, createPasswordResetToken, findToken, deleteToken, deleteUser
};
