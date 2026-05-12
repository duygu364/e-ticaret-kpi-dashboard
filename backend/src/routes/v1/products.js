'use strict';

const router = require('express').Router();
const { getPerformance, getBrands, getBrandList, findCategories } = require('../../models/product');
const { success, error } = require('../../utils/formatters');

/**
 * @swagger
 * tags:
 *   name: Products
 *   description: Ürün ve marka performans analizi
 */

/**
 * @swagger
 * /api/v1/products/performance:
 *   get:
 *     summary: Ürün bazlı performans listesi
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: date_from
 *         schema: { type: string }
 *       - in: query
 *         name: date_to
 *         schema: { type: string }
 *       - in: query
 *         name: brand
 *         schema: { type: string }
 *       - in: query
 *         name: sort_by
 *         schema: { type: string }
 *       - in: query
 *         name: limit
 *         schema: { type: integer }
 *     responses:
 *       200:
 *         description: Ürün performans listesi
 */
router.get('/performance', async (req, res, next) => {
  try {
    const { date_from, date_to, brand, category, sort_by, limit } = req.query;
    const rows = await getPerformance({ date_from, date_to, brand, category, sort_by, limit });
    res.json(success({ rows }, { total: rows.length }));
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/products/brands:
 *   get:
 *     summary: Marka bazlı özet
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: query
 *         name: date_from
 *         schema: { type: string }
 *       - in: query
 *         name: date_to
 *         schema: { type: string }
 *     responses:
 *       200:
 *         description: Marka bazlı performans özeti
 */
router.get('/brands', async (req, res, next) => {
  try {
    const { date_from, date_to } = req.query;
    const rows = await getBrands({ date_from, date_to });
    res.json(success({ rows }, { total: rows.length }));
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/products/brand-list:
 *   get:
 *     summary: Filtre dropdown için distinct marka listesi
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Marka adları listesi
 */
router.get('/brand-list', async (req, res, next) => {
  try {
    const brands = await getBrandList();
    res.json(success({ brands }, { total: brands.length }));
  } catch (err) {
    next(err);
  }
});

/**
 * @swagger
 * /api/v1/products/category-list:
 *   get:
 *     summary: Filtre dropdown için distinct kategori listesi
 *     tags: [Products]
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       200:
 *         description: Kategori adları listesi
 */
router.get('/category-list', async (req, res, next) => {
  try {
    const categories = await findCategories();
    res.json(success({ categories }, { total: categories.length }));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
