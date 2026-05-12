'use strict';

const router = require('express').Router();
const ViewModel = require('../../models/view');
const { success, error } = require('../../utils/formatters');
const { auditLog } = require('../../utils/auditLogger');
const { requirePermission } = require('../../middleware/auth');

router.use(requirePermission('views', 'view'));

/**
 * @swagger
 * tags:
 *   name: Views
 *   description: Kaydedilmiş dashboard görünümleri
 */

/**
 * @swagger
 * /api/v1/views:
 *   get:
 *     summary: Kullanıcının kaydedilmiş görünümlerini listele
 *     tags: [Views]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Görünüm listesi
 */
router.get('/', async (req, res, next) => {
  try {
    const rows = await ViewModel.getAllViews(req.user.id);
    res.json(success({ views: rows }, { total: rows.length }));
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/views/{id}:
 *   get:
 *     summary: Tek görünüm detayı
 *     tags: [Views]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Görünüm detayı
 *       404:
 *         description: Bulunamadı
 */
router.get('/:id', async (req, res, next) => {
  try {
    const view = await ViewModel.getViewById(req.params.id, req.user.id);
    if (!view) return res.status(404).json(error('NOT_FOUND', 'Görünüm bulunamadı'));
    res.json(success({ view }));
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/views:
 *   post:
 *     summary: Yeni görünüm kaydet
 *     tags: [Views]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, layout]
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               layout:
 *                 type: object
 *               filters:
 *                 type: object
 *               is_default:
 *                 type: boolean
 *     responses:
 *       201:
 *         description: Görünüm oluşturuldu
 */
router.post('/', requirePermission('views', 'create'), async (req, res, next) => {
  try {
    const { name, description, layout, filters, is_default = false } = req.body;
    if (!name || !layout) {
      return res.status(400).json(error('VALIDATION_ERROR', 'name ve layout zorunlu'));
    }
    const id = await ViewModel.createView(req.user.id, name, description, layout, filters, is_default);
    await auditLog({ userId: req.user.id, action: 'VIEW_CREATE', recordId: String(id) });
    res.status(201).json(success({ id }));
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/views/{id}:
 *   put:
 *     summary: Görünümü güncelle
 *     tags: [Views]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               layout:
 *                 type: object
 *               filters:
 *                 type: object
 *               is_default:
 *                 type: boolean
 *     responses:
 *       200:
 *         description: Güncellendi
 *       404:
 *         description: Bulunamadı
 */
router.put('/:id', requirePermission('views', 'create'), async (req, res, next) => {
  try {
    const existing = await ViewModel.getViewById(req.params.id, req.user.id);
    if (!existing) return res.status(404).json(error('NOT_FOUND', 'Görünüm bulunamadı'));

    const { name, description, layout, filters, is_default } = req.body;
    const affected = await ViewModel.updateView(req.params.id, req.user.id, { name, description, layout, filters, is_default });
    if (affected === 0) return res.status(400).json(error('VALIDATION_ERROR', 'Güncellenecek alan yok'));

    await auditLog({ userId: req.user.id, action: 'VIEW_UPDATE', recordId: String(req.params.id) });
    res.json(success({ updated: true }));
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/views/{id}/default:
 *   put:
 *     summary: Görünümü varsayılan yap
 *     tags: [Views]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Varsayılan olarak ayarlandı
 *       404:
 *         description: Bulunamadı
 */
router.put('/:id/default', requirePermission('views', 'create'), async (req, res, next) => {
  try {
    const existing = await ViewModel.getViewById(req.params.id, req.user.id);
    if (!existing) return res.status(404).json(error('NOT_FOUND', 'Görünüm bulunamadı'));

    await ViewModel.updateView(req.params.id, req.user.id, { is_default: true });
    await auditLog({ userId: req.user.id, action: 'VIEW_SET_DEFAULT', recordId: String(req.params.id) });
    res.json(success({ updated: true }));
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/views/{id}:
 *   delete:
 *     summary: Görünümü sil
 *     tags: [Views]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: integer
 *     responses:
 *       200:
 *         description: Silindi
 *       404:
 *         description: Bulunamadı
 */
router.delete('/:id', requirePermission('views', 'delete'), async (req, res, next) => {
  try {
    const affected = await ViewModel.deleteView(req.params.id, req.user.id);
    if (affected === 0) return res.status(404).json(error('NOT_FOUND', 'Görünüm bulunamadı'));
    await auditLog({ userId: req.user.id, action: 'VIEW_DELETE', recordId: String(req.params.id) });
    res.json(success({ deleted: true }));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
