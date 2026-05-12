'use strict';

const jwt = require('jsonwebtoken');
const env = require('../config/env');
const { error } = require('../utils/formatters');

// Analitik sayfalar — viewer ve tüm roller görebilir
const ANALYTICS_PAGES = new Set([
  'dashboard', 'channels', 'campaigns', 'products', 'traffic', 'funnel', 'cohort',
]);

// Role → permissions in-memory cache: { roleName: { pageKey: { can_view, can_create, ... } } }
// admin ve viewer hardcoded — diğerleri DB'den yüklenir
const _cache = new Map();

async function _loadPermissions(roleName) {
  if (_cache.has(roleName)) return _cache.get(roleName);
  const RoleModel = require('../models/role');
  const perms = await RoleModel.getPermissionsByRoleName(roleName);
  _cache.set(roleName, perms);
  return perms;
}

// Rol izinleri güncellenince cache temizlenir
function clearPermissionsCache(roleName) {
  if (roleName) {
    _cache.delete(roleName);
  } else {
    _cache.clear();
  }
}

function verifyToken(req, res, next) {
  const header = req.headers['authorization'];
  const token = header && header.startsWith('Bearer ') ? header.slice(7) : null;

  if (!token) {
    return res.status(401).json(error('UNAUTHORIZED', 'Token gerekli'));
  }

  try {
    req.user = jwt.verify(token, env.jwt.secret);
    next();
  } catch {
    return res.status(401).json(error('INVALID_TOKEN', 'Geçersiz veya süresi dolmuş token'));
  }
}

// Geriye dönük uyumluluk — mevcut requireRole çağrıları çalışmaya devam eder
function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) {
      return res.status(401).json(error('UNAUTHORIZED', 'Token gerekli'));
    }
    if (!roles.includes(req.user.role)) {
      return res.status(403).json(error('FORBIDDEN', `Bu işlem için yetkiniz yok. Gerekli rol: ${roles.join(' veya ')}`));
    }
    next();
  };
}

// Dinamik yetki kontrolü: requirePermission('import', 'create')
function requirePermission(page, action) {
  return async (req, res, next) => {
    if (!req.user) {
      return res.status(401).json(error('UNAUTHORIZED', 'Token gerekli'));
    }

    const role = req.user.role;

    // Admin her zaman geçer
    if (role === 'admin') return next();

    // Viewer: sadece analitik sayfaları görüntüleyebilir
    if (role === 'viewer') {
      if (action === 'view' && ANALYTICS_PAGES.has(page)) return next();
      return res.status(403).json(error('FORBIDDEN', 'Bu sayfaya erişim yetkiniz yok'));
    }

    try {
      const perms = await _loadPermissions(role);
      const pagePerm = perms[page];

      if (!pagePerm) {
        return res.status(403).json(error('FORBIDDEN', 'Bu sayfaya erişim yetkiniz yok'));
      }

      const actionKey = `can_${action}`;
      if (!pagePerm[actionKey]) {
        return res.status(403).json(error('FORBIDDEN', `Bu işlem için yetkiniz yok (${page}:${action})`));
      }

      next();
    } catch (err) {
      next(err);
    }
  };
}

module.exports = { verifyToken, requireRole, requirePermission, clearPermissionsCache };
