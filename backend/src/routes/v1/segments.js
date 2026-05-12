'use strict';

const router = require('express').Router();
const SegmentModel = require('../../models/segment');
const { success, error } = require('../../utils/formatters');
const { auditLog } = require('../../utils/auditLogger');
const { requirePermission } = require('../../middleware/auth');
const { getSegmentAnalytics } = require('../../models/segment');

// Segmentler sayfasına erişim tüm route'lar için zorunlu
router.use(requirePermission('segments', 'view'));

/**
 * @swagger
 * tags:
 *   name: Segments
 *   description: Kullanıcı tanımlı segmentler
 */

/**
 * @swagger
 * /api/v1/segments:
 *   get:
 *     summary: Segment listesi
 *     tags: [Segments]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Aktif segmentler
 */
router.get('/', async (_req, res, next) => {
  try {
    const rows = await SegmentModel.getAllSegments();
    res.json(success({ segments: rows }, { total: rows.length }));
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/segments/{id}:
 *   get:
 *     summary: Segment detayı
 *     tags: [Segments]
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
 *         description: Segment detayı
 *       404:
 *         description: Bulunamadı
 */
router.get('/:id', async (req, res, next) => {
  try {
    const segment = await SegmentModel.getSegmentById(req.params.id);
    if (!segment) return res.status(404).json(error('NOT_FOUND', 'Segment bulunamadı'));
    res.json(success({ segment }));
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/segments:
 *   post:
 *     summary: Yeni segment oluştur
 *     tags: [Segments]
 *     security:
 *       - bearerAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required: [name, rules]
 *             properties:
 *               name:
 *                 type: string
 *               description:
 *                 type: string
 *               rules:
 *                 type: object
 *                 example: {"channel": "Paid Social", "device": "mobile"}
 *     responses:
 *       201:
 *         description: Segment oluşturuldu
 */
router.post('/', requirePermission('segments', 'create'), async (req, res, next) => {
  try {
    const { name, description, rules } = req.body;
    if (!name || !rules || typeof rules !== 'object') {
      return res.status(400).json(error('VALIDATION_ERROR', 'name ve rules (object) zorunlu'));
    }
    const id = await SegmentModel.createSegment(req.user.id, name, description, rules);
    await auditLog({ userId: req.user.id, action: 'SEGMENT_CREATE', recordId: String(id), newValue: rules });
    res.status(201).json(success({ id }));
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/segments/{id}:
 *   put:
 *     summary: Segment güncelle
 *     tags: [Segments]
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
 *               rules:
 *                 type: object
 *     responses:
 *       200:
 *         description: Güncellendi
 *       404:
 *         description: Bulunamadı
 */
router.put('/:id', requirePermission('segments', 'create'), async (req, res, next) => {
  try {
    const existing = await SegmentModel.getSegmentById(req.params.id);
    if (!existing) return res.status(404).json(error('NOT_FOUND', 'Segment bulunamadı'));

    const { name, description, rules } = req.body;
    const affected = await SegmentModel.updateSegment(req.params.id, { name, description, rules });
    if (affected === 0) return res.status(400).json(error('VALIDATION_ERROR', 'Güncellenecek alan yok'));

    await auditLog({ userId: req.user.id, action: 'SEGMENT_UPDATE', recordId: String(req.params.id), oldValue: existing.rules, newValue: rules });
    res.json(success({ updated: true }));
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/segments/{id}:
 *   delete:
 *     summary: Segment sil (soft delete)
 *     tags: [Segments]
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
router.delete('/:id', requirePermission('segments', 'delete'), async (req, res, next) => {
  try {
    const affected = await SegmentModel.deleteSegment(req.params.id);
    if (affected === 0) return res.status(404).json(error('NOT_FOUND', 'Segment bulunamadı'));
    await auditLog({ userId: req.user.id, action: 'SEGMENT_DELETE', recordId: String(req.params.id) });
    res.json(success({ deleted: true }));
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/segments/{id}/preview:
 *   get:
 *     summary: Segment kurallarına uyan sipariş sayısını önizle
 *     tags: [Segments]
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
 *         description: Eşleşen sipariş ve müşteri sayısı
 *       404:
 *         description: Bulunamadı
 */
/**
 * @swagger
 * /api/v1/segments/{id}/analytics:
 *   get:
 *     summary: Segment analitik özeti
 *     tags: [Segments]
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
 *         description: Müşteri sayısı, ciro, AOV, top kategoriler, kanal dağılımı
 *       404:
 *         description: Bulunamadı
 */
router.get('/:id/analytics', async (req, res, next) => {
  try {
    const segment = await SegmentModel.getSegmentById(req.params.id);
    if (!segment) return res.status(404).json(error('NOT_FOUND', 'Segment bulunamadı'));

    const rules = typeof segment.rules === 'string' ? JSON.parse(segment.rules) : segment.rules;
    const analytics = await getSegmentAnalytics(rules);
    res.json(success(analytics));
  } catch (err) {
    next(err);
  }
});

router.get('/:id/preview', async (req, res, next) => {
  try {
    const segment = await SegmentModel.getSegmentById(req.params.id);
    if (!segment) return res.status(404).json(error('NOT_FOUND', 'Segment bulunamadı'));

    const rules = typeof segment.rules === 'string' ? JSON.parse(segment.rules) : segment.rules;
    const counts = await SegmentModel.previewSegment(rules);
    res.json(success({ rules, matching_orders: counts.matching_orders, matching_customers: counts.matching_customers }));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
