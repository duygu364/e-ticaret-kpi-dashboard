'use strict';

const { pool } = require('../config/database');

async function getRoles() {
  const [rows] = await pool.query(
    'SELECT id, name, display_name, description, is_system, created_at FROM roles ORDER BY is_system DESC, created_at ASC'
  );
  return rows;
}

async function getRoleById(id) {
  const [[row]] = await pool.query(
    'SELECT id, name, display_name, description, is_system, created_at FROM roles WHERE id = ?',
    [id]
  );
  return row || null;
}

async function getRoleByName(name) {
  const [[row]] = await pool.query(
    'SELECT id, name, display_name, description, is_system FROM roles WHERE name = ?',
    [name]
  );
  return row || null;
}

async function createRole({ name, display_name, description }) {
  const [result] = await pool.query(
    'INSERT INTO roles (name, display_name, description, is_system) VALUES (?, ?, ?, 0)',
    [name, display_name, description || null]
  );
  return getRoleById(result.insertId);
}

async function updateRole(id, { display_name, description }) {
  await pool.query(
    'UPDATE roles SET display_name = ?, description = ? WHERE id = ? AND is_system = 0',
    [display_name, description || null, id]
  );
  return getRoleById(id);
}

async function deleteRole(id) {
  const [[role]] = await pool.query('SELECT is_system FROM roles WHERE id = ?', [id]);
  if (!role) throw Object.assign(new Error('Rol bulunamadı'), { status: 404 });
  if (role.is_system) throw Object.assign(new Error('Sistem rolleri silinemez'), { status: 400 });

  const [[{ count }]] = await pool.query('SELECT COUNT(*) AS count FROM users WHERE role = (SELECT name FROM roles WHERE id = ?)', [id]);
  if (count > 0) throw Object.assign(new Error('Bu role sahip kullanıcılar var, önce rolleri değiştirin'), { status: 400 });

  await pool.query('DELETE FROM roles WHERE id = ?', [id]);
}

async function getPermissions(roleId) {
  const [rows] = await pool.query(
    'SELECT page_key, can_view, can_create, can_delete, can_export FROM role_page_permissions WHERE role_id = ?',
    [roleId]
  );
  const perms = {};
  for (const r of rows) {
    perms[r.page_key] = {
      can_view:   !!r.can_view,
      can_create: !!r.can_create,
      can_delete: !!r.can_delete,
      can_export: !!r.can_export,
    };
  }
  return perms;
}

async function updatePermissions(roleId, permissions) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();
    await conn.query('DELETE FROM role_page_permissions WHERE role_id = ?', [roleId]);
    for (const [pageKey, perms] of Object.entries(permissions)) {
      await conn.query(
        'INSERT INTO role_page_permissions (role_id, page_key, can_view, can_create, can_delete, can_export) VALUES (?, ?, ?, ?, ?, ?)',
        [roleId, pageKey, perms.can_view ? 1 : 0, perms.can_create ? 1 : 0, perms.can_delete ? 1 : 0, perms.can_export ? 1 : 0]
      );
    }
    await conn.commit();
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

// Kullanıcının rol adına göre izinlerini döner (cache miss → DB)
async function getPermissionsByRoleName(roleName) {
  const role = await getRoleByName(roleName);
  if (!role) return {};
  return getPermissions(role.id);
}

module.exports = { getRoles, getRoleById, getRoleByName, createRole, updateRole, deleteRole, getPermissions, updatePermissions, getPermissionsByRoleName };
