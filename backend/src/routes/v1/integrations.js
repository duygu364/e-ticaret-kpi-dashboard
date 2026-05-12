'use strict';

const express = require('express');
const router = express.Router();
const { requireRole, requirePermission } = require('../../middleware/auth');
const { success, error } = require('../../utils/formatters');

const ga4 = require('../../integrations/googleAnalytics');
const googleAds = require('../../integrations/googleAds');
const metaAds = require('../../integrations/metaAds');

const PLATFORMS = {
  ga4: { label: 'Google Analytics 4', integration: ga4 },
  googleAds: { label: 'Google Ads', integration: googleAds },
  metaAds: { label: 'Meta Ads', integration: metaAds },
};

/**
 * @swagger
 * /api/v1/integrations/status:
 *   get:
 *     summary: Tüm platform credentials durumunu döner
 *     tags: [Integrations]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Platform durumları
 *       403:
 *         description: Yetkisiz
 */
router.get('/status', requirePermission('import', 'view'), (req, res) => {
  try {
    const platforms = {};
    for (const [key, { label, integration }] of Object.entries(PLATFORMS)) {
      const { ready, missing } = integration.checkCredentials();
      platforms[key] = { label, ready, missing };
    }
    res.json(success({ platforms }));
  } catch (err) {
    res.status(500).json(error('INTEGRATION_ERROR', err.message));
  }
});

/**
 * @swagger
 * /api/v1/integrations/test/{platform}:
 *   post:
 *     summary: Belirtilen platform bağlantısını test eder
 *     tags: [Integrations]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: platform
 *         required: true
 *         schema:
 *           type: string
 *           enum: [ga4, googleAds, metaAds]
 *     responses:
 *       200:
 *         description: Test sonucu
 *       400:
 *         description: Geçersiz platform
 *       403:
 *         description: Yetkisiz
 */
router.post('/test/:platform', requireRole('admin'), async (req, res) => {
  const { platform } = req.params;
  if (!PLATFORMS[platform]) {
    return res.status(400).json(error('INVALID_PLATFORM', `Geçersiz platform: ${platform}. Geçerli değerler: ${Object.keys(PLATFORMS).join(', ')}`));
  }

  try {
    const { label, integration } = PLATFORMS[platform];
    const result = await integration.testConnection();
    res.json(success({ platform, label, ...result }));
  } catch (err) {
    res.status(500).json(error('CONNECTION_ERROR', err.message));
  }
});

module.exports = router;
