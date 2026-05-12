'use strict';

const notificationModel = require('../models/notification');
const { success, error } = require('../utils/formatters');

async function list(req, res, next) {
  try {
    const page = +(req.query.page || 1);
    const limit = +(req.query.limit || 20);
    const result = await notificationModel.findAll({ userId: req.user.id, page, limit });
    res.json(success(result.rows, { total: result.total, unreadCount: result.unreadCount, page, limit }));
  } catch (err) {
    next(err);
  }
}

async function markRead(req, res, next) {
  try {
    const { id } = req.params;
    await notificationModel.markAsRead(id, req.user.id);
    res.json(success({ message: 'Bildirim okundu olarak işaretlendi' }));
  } catch (err) {
    next(err);
  }
}

async function markAllRead(req, res, next) {
  try {
    await notificationModel.markAllAsRead(req.user.id);
    res.json(success({ message: 'Tüm bildirimler okundu olarak işaretlendi' }));
  } catch (err) {
    next(err);
  }
}

module.exports = { list, markRead, markAllRead };
