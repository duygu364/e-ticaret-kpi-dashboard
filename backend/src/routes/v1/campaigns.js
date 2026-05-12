'use strict';

const router = require('express').Router();
const { getProductsByCampaign } = require('../../models/campaign');
const { success } = require('../../utils/formatters');

/**
 * @swagger
 * tags:
 *   name: Campaigns
 *   description: Kampanya detay analizi
 */

/**
 * @swagger
 * /api/v1/campaigns/{name}/products:
 *   get:
 *     summary: Kampanyaya atfedilen ürün listesi (sipariş seviyesi attribution)
 *     tags: [Campaigns]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: name
 *         required: true
 *         schema: { type: string }
 *       - in: query
 *         name: date_from
 *         schema: { type: string }
 *       - in: query
 *         name: date_to
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Kampanyaya ait ürün listesi ve attribution notu
 */
router.get('/:name/products', async (req, res, next) => {
  try {
    const { name } = req.params;
    const { date_from, date_to } = req.query;
    const rows = await getProductsByCampaign({ campaignName: name, date_from, date_to });
    res.json(success({
      rows,
      attribution_note: 'Ürün-kampanya ilişkisi sipariş seviyesinde attribution ile hesaplanmaktadır. Bir siparişin campaign_name alanı hangi kampanyaya işaret ediyorsa, o siparişin tüm ürünleri o kampanyaya atfedilir.',
    }, { total: rows.length }));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
