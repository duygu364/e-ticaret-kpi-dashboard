'use strict';

const RoleModel = require('../models/role');
const { success, error } = require('../utils/formatters');
const { clearPermissionsCache } = require('../middleware/auth');

async function listRoles(req, res, next) {
  try {
    const roles = await RoleModel.getRoles();
    const result = await Promise.all(
      roles.map(async (r) => ({
        ...r,
        permissions: await RoleModel.getPermissions(r.id),
      }))
    );
    res.json(success({ roles: result }));
  } catch (err) {
    next(err);
  }
}

async function createRole(req, res, next) {
  try {
    const { name, display_name, description } = req.body;
    if (!name || !display_name) {
      return res.status(400).json(error('VALIDATION_ERROR', 'name ve display_name zorunludur'));
    }
    if (!/^[a-z_]+$/.test(name)) {
      return res.status(400).json(error('VALIDATION_ERROR', 'name sadece küçük harf ve alt çizgi içerebilir'));
    }
    const role = await RoleModel.createRole({ name, display_name, description });
    res.status(201).json(success({ role }));
  } catch (err) {
    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json(error('DUPLICATE', 'Bu isimde bir rol zaten mevcut'));
    }
    next(err);
  }
}

async function updateRole(req, res, next) {
  try {
    const { id } = req.params;
    const { display_name, description } = req.body;
    if (!display_name) {
      return res.status(400).json(error('VALIDATION_ERROR', 'display_name zorunludur'));
    }
    const role = await RoleModel.getRoleById(id);
    if (!role) return res.status(404).json(error('NOT_FOUND', 'Rol bulunamadı'));
    if (role.is_system) return res.status(400).json(error('FORBIDDEN', 'Sistem rolleri düzenlenemez'));
    const updated = await RoleModel.updateRole(id, { display_name, description });
    res.json(success({ role: updated }));
  } catch (err) {
    next(err);
  }
}

async function deleteRole(req, res, next) {
  try {
    await RoleModel.deleteRole(req.params.id);
    res.json(success({ message: 'Rol silindi' }));
  } catch (err) {
    if (err.status) return res.status(err.status).json(error('ERROR', err.message));
    next(err);
  }
}

async function getPermissions(req, res, next) {
  try {
    const role = await RoleModel.getRoleById(req.params.id);
    if (!role) return res.status(404).json(error('NOT_FOUND', 'Rol bulunamadı'));
    const permissions = await RoleModel.getPermissions(role.id);
    res.json(success({ role_id: role.id, role_name: role.name, permissions }));
  } catch (err) {
    next(err);
  }
}

async function updatePermissions(req, res, next) {
  try {
    const role = await RoleModel.getRoleById(req.params.id);
    if (!role) return res.status(404).json(error('NOT_FOUND', 'Rol bulunamadı'));
    if (role.is_system) return res.status(400).json(error('FORBIDDEN', 'Sistem rolleri izinleri değiştirilemez'));

    const { permissions } = req.body;
    if (!permissions || typeof permissions !== 'object') {
      return res.status(400).json(error('VALIDATION_ERROR', 'permissions objesi zorunludur'));
    }

    await RoleModel.updatePermissions(role.id, permissions);
    clearPermissionsCache(role.name);

    const updated = await RoleModel.getPermissions(role.id);
    res.json(success({ role_id: role.id, permissions: updated }));
  } catch (err) {
    next(err);
  }
}

module.exports = { listRoles, createRole, updateRole, deleteRole, getPermissions, updatePermissions };
