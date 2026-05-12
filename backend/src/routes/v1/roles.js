'use strict';

const router = require('express').Router();
const { requireRole } = require('../../middleware/auth');
const ctrl = require('../../controllers/roleController');

// Tüm rol endpoint'leri sadece admin erişebilir
router.use(requireRole('admin'));

/**
 * @swagger
 * tags:
 *   name: Roles
 *   description: Rol ve sayfa izin yönetimi (sadece admin)
 */

/**
 * @swagger
 * /api/v1/roles:
 *   get:
 *     summary: Tüm rolleri ve izinlerini listele
 *     tags: [Roles]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Rol listesi
 */
router.get('/', ctrl.listRoles);

/**
 * @swagger
 * /api/v1/roles:
 *   post:
 *     summary: Yeni rol oluştur
 *     tags: [Roles]
 *     security:
 *       - bearerAuth: []
 */
router.post('/', ctrl.createRole);

/**
 * @swagger
 * /api/v1/roles/{id}:
 *   put:
 *     summary: Rol bilgilerini güncelle (sadece özel roller)
 *     tags: [Roles]
 *     security:
 *       - bearerAuth: []
 */
router.put('/:id', ctrl.updateRole);

/**
 * @swagger
 * /api/v1/roles/{id}:
 *   delete:
 *     summary: Rol sil (sadece kullanıcısı olmayan özel roller)
 *     tags: [Roles]
 *     security:
 *       - bearerAuth: []
 */
router.delete('/:id', ctrl.deleteRole);

/**
 * @swagger
 * /api/v1/roles/{id}/permissions:
 *   get:
 *     summary: Rolün sayfa izinlerini getir
 *     tags: [Roles]
 *     security:
 *       - bearerAuth: []
 */
router.get('/:id/permissions', ctrl.getPermissions);

/**
 * @swagger
 * /api/v1/roles/{id}/permissions:
 *   put:
 *     summary: Rolün sayfa izinlerini güncelle (sadece özel roller)
 *     tags: [Roles]
 *     security:
 *       - bearerAuth: []
 */
router.put('/:id/permissions', ctrl.updatePermissions);

module.exports = router;
