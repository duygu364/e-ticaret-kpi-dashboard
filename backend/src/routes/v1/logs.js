'use strict';

const router = require('express').Router();
const LogModel = require('../../models/log');
const { success } = require('../../utils/formatters');
const { requirePermission } = require('../../middleware/auth');

/**
 * @swagger
 * tags:
 *   name: Logs
 *   description: Audit ve API log kayıtları (sadece admin)
 */

/**
 * @swagger
 * /api/v1/logs/audit:
 *   get:
 *     summary: Audit log kayıtları
 *     tags: [Logs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: user_id
 *         schema:
 *           type: integer
 *       - in: query
 *         name: action
 *         schema:
 *           type: string
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *     responses:
 *       200:
 *         description: Audit log listesi
 *       403:
 *         description: Sadece admin erişebilir
 */
router.get('/audit', requirePermission('logs', 'view'), async (req, res, next) => {
  try {
    const { user_id, action, page = 1, limit = 50 } = req.query;
    const { rows, total } = await LogModel.getAuditLogs(page, limit, user_id, action);
    res.json(success({ logs: rows }, { total, page: Number(page), limit: Number(limit) }));
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/logs/api:
 *   get:
 *     summary: API istek log kayıtları
 *     tags: [Logs]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: endpoint
 *         schema:
 *           type: string
 *       - in: query
 *         name: status_code
 *         schema:
 *           type: integer
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           default: 50
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           default: 1
 *     responses:
 *       200:
 *         description: API log listesi
 *       403:
 *         description: Sadece admin erişebilir
 */
router.get('/api', requirePermission('logs', 'view'), async (req, res, next) => {
  try {
    const { endpoint, status_code, page = 1, limit = 50 } = req.query;
    const { rows, total } = await LogModel.getApiLogs(page, limit, endpoint, status_code);
    res.json(success({ logs: rows }, { total, page: Number(page), limit: Number(limit) }));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
