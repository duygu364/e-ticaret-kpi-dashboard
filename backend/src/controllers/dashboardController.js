'use strict';

const DashboardModel = require('../models/dashboard');
const { success } = require('../utils/formatters');

async function getTrend(req, res, next) {
  try {
    const { date_from, date_to, channel, campaign, device, city } = req.query;
    const rows = await DashboardModel.getTrend(date_from, date_to, channel, campaign, device, city);
    res.json(success({ rows }, { total: rows.length }));
  } catch (err) {
    next(err);
  }
}

async function getChannelPerformance(req, res, next) {
  try {
    const { date_from, date_to, channel, revenue_min, revenue_max, roas_min, roas_max, orders_min, orders_max } = req.query;
    const rows = await DashboardModel.getChannelPerformance(
      date_from, date_to, channel,
      { revenueMin: revenue_min, revenueMax: revenue_max, roasMin: roas_min, roasMax: roas_max, ordersMin: orders_min, ordersMax: orders_max }
    );
    res.json(success({ rows }, { total: rows.length }));
  } catch (err) {
    next(err);
  }
}

async function getPlatformPerformance(req, res, next) {
  try {
    const { date_from, date_to } = req.query;
    const rows = await DashboardModel.getPlatformPerformance(date_from, date_to);
    res.json(success({ rows }, { total: rows.length }));
  } catch (err) {
    next(err);
  }
}

async function getCampaignPerformance(req, res, next) {
  try {
    const { date_from, date_to, campaign, platform, revenue_min, revenue_max, roas_min, roas_max } = req.query;
    const rows = await DashboardModel.getCampaignPerformance(
      date_from, date_to, campaign, platform,
      { revenueMin: revenue_min, revenueMax: revenue_max, roasMin: roas_min, roasMax: roas_max }
    );
    res.json(success({ rows }, { total: rows.length }));
  } catch (err) {
    next(err);
  }
}

async function getFunnel(req, res, next) {
  try {
    const { date_from, date_to, channel } = req.query;
    const funnel = await DashboardModel.getFunnel(date_from, date_to, channel);
    res.json(success({ funnel }, { steps: funnel.length }));
  } catch (err) {
    next(err);
  }
}

module.exports = { getTrend, getChannelPerformance, getPlatformPerformance, getCampaignPerformance, getFunnel };
