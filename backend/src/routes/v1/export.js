'use strict';

const router = require('express').Router();
const ExportDataModel = require('../../models/exportData');
const { success, error } = require('../../utils/formatters');
const { auditLog } = require('../../utils/auditLogger');
const { requirePermission } = require('../../middleware/auth');

/**
 * @swagger
 * tags:
 *   name: Export
 *   description: Veri dışa aktarma
 */

/**
 * @swagger
 * /api/v1/export:
 *   get:
 *     summary: KPI verilerini JSON formatında dışa aktar
 *     tags: [Export]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: table
 *         required: true
 *         schema:
 *           type: string
 *           enum: [kpi_daily_traffic, kpi_daily_ads, kpi_daily_sales, agg_channel_performance, agg_campaign_performance, agg_product_performance, agg_cohort_retention]
 *         description: Dışa aktarılacak tablo
 *       - in: query
 *         name: date_from
 *         schema:
 *           type: string
 *           format: date
 *       - in: query
 *         name: date_to
 *         schema:
 *           type: string
 *           format: date
 *     responses:
 *       200:
 *         description: Tablo verisi JSON formatında
 *       400:
 *         description: Geçersiz tablo adı
 *       403:
 *         description: Viewer rolü export yapamaz
 */
router.get('/', requirePermission('export', 'export'), async (req, res, next) => {
  try {
    const { table, date_from, date_to, channel, platform, brand, category } = req.query;
    const filters = { channel, platform, brand, category };
    const rows = await ExportDataModel.getTableData(table, date_from, date_to, filters);
    await auditLog({ userId: req.user.id, action: 'EXPORT', tableName: table, recordId: String(rows.length) });
    res.json(success({ table, rows }, { total: rows.length }));
  } catch (err) {
    if (err.code === 'INVALID_TABLE') {
      return res.status(400).json(error('INVALID_TABLE', err.message));
    }
    next(err);
  }
});

module.exports = router;
