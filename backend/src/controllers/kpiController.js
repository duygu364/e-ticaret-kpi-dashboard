'use strict';

const KpiModel = require('../models/kpi');
const runner = require('../kpi/runner');
const { success } = require('../utils/formatters');
const { auditLog } = require('../utils/auditLogger');

async function runKpi(req, res, next) {
  try {
    const triggeredBy = req.user.id;
    const results = await runner.runAllKpi(triggeredBy);
    await auditLog({ userId: triggeredBy, action: 'KPI_RUN', tableName: 'kpi_*', recordId: String(results.length) });
    res.json(success({ results }, { tables: results.length }));
  } catch (err) {
    next(err);
  }
}

async function getSummary(req, res, next) {
  try {
    const { date_from, date_to, channel, campaign, device, city } = req.query;
    const { traffic, ads, sales } = await KpiModel.getSummary(date_from, date_to, channel, campaign, device, city);
    const meta = channel ? { channel_scope: 'traffic_only' } : {};
    res.json(success({ traffic, ads, sales }, meta));
  } catch (err) {
    next(err);
  }
}

module.exports = { runKpi, getSummary };
