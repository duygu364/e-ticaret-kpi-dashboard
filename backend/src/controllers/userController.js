'use strict';

const userModel = require('../models/user');
const { success, error } = require('../utils/formatters');
const { auditLog } = require('../utils/auditLogger');

/**
 * GET /api/v1/users
 * Returns list of users (Admin only)
 */
async function getUsers(req, res, next) {
  try {
    const page = parseInt(req.query.page) || 1;
    const limit = parseInt(req.query.limit) || 20;
    
    const result = await userModel.findAll({ page, limit });
    res.json(success(result));
  } catch (err) {
    next(err);
  }
}

/**
 * PUT /api/v1/users/:id/role
 * Updates a user's role/status (Admin only)
 */
async function updateUser(req, res, next) {
  try {
    const { id } = req.params;
    const { role, status, is_active } = req.body;

    // Prevent changing own role/status to avoid locking oneself out
    if (parseInt(id) === req.user.id && (role || status === 'suspended' || is_active === false)) {
      return res.status(403).json(error('FORBIDDEN', 'Kendi yetkinizi düşüremez veya hesabınızı askıya alamazsınız.'));
    }

    const user = await userModel.findById(id);
    if (!user) {
      return res.status(404).json(error('NOT_FOUND', 'Kullanıcı bulunamadı'));
    }

    const VALID_ROLES    = ['admin', 'marketing', 'ecommerce', 'manager', 'viewer'];
    const VALID_STATUSES = ['active', 'invited', 'suspended'];

    if (role && !VALID_ROLES.includes(role)) {
      return res.status(400).json(error('VALIDATION_ERROR', `Geçersiz rol. İzin verilen roller: ${VALID_ROLES.join(', ')}`));
    }
    if (status && !VALID_STATUSES.includes(status)) {
      return res.status(400).json(error('VALIDATION_ERROR', `Geçersiz durum. İzin verilen durumlar: ${VALID_STATUSES.join(', ')}`));
    }

    const updates = {};
    if (role) updates.role = role;
    if (status) updates.status = status;
    if (is_active !== undefined) updates.isActive = is_active;

    await userModel.update(id, updates);
    await auditLog({ userId: req.user.id, action: 'UPDATE_USER', tableName: 'users', recordId: id, ipAddress: req.ip });

    res.json(success({ message: 'Kullanıcı güncellendi.' }));
  } catch (err) {
    next(err);
  }
}

/**
 * DELETE /api/v1/users/:id
 * Deletes a user (Admin only)
 */
async function deleteUser(req, res, next) {
  try {
    const { id } = req.params;

    if (parseInt(id) === req.user.id) {
      return res.status(403).json(error('FORBIDDEN', 'Kendi hesabınızı silemezsiniz.'));
    }

    const user = await userModel.findById(id);
    if (!user) {
      return res.status(404).json(error('NOT_FOUND', 'Kullanıcı bulunamadı'));
    }

    await userModel.deleteUser(id);
    await auditLog({ userId: req.user.id, action: 'DELETE_USER', tableName: 'users', recordId: id, ipAddress: req.ip });

    res.json(success({ message: 'Kullanıcı silindi.' }));
  } catch (err) {
    next(err);
  }
}

module.exports = { getUsers, updateUser, deleteUser };
