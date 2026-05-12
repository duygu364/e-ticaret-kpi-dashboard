'use strict';

const { pool } = require('../config/database');

async function getSummary(dateFrom, dateTo, channel, campaign, device, city) {
  const useRawTraffic = !!(device || city);
  const trafficTable = useRawTraffic ? 'ga4_traffic' : 'kpi_daily_traffic';
  const trafficConditions = [];
  const trafficParams = [];
  if (dateFrom) { trafficConditions.push('date >= ?');              trafficParams.push(dateFrom); }
  if (dateTo)   { trafficConditions.push('date <= ?');              trafficParams.push(dateTo); }
  if (channel)  { trafficConditions.push(`${useRawTraffic ? 'session_default_channel_group' : 'channel_group'} = ?`);      trafficParams.push(channel); }
  if (useRawTraffic) {
    if (device)   { trafficConditions.push('device_category = ?');    trafficParams.push(device); }
    if (city)     { trafficConditions.push('city = ?');               trafficParams.push(city); }
  }
  const trafficWhere = trafficConditions.length ? `WHERE ${trafficConditions.join(' AND ')}` : '';

  // Ads sorgusu — campaign filtresi: campaign_name = ?
  const adsConditions = [];
  const adsParams = [];
  if (dateFrom)  { adsConditions.push('date >= ?');          adsParams.push(dateFrom); }
  if (dateTo)    { adsConditions.push('date <= ?');          adsParams.push(dateTo); }
  if (campaign)  { adsConditions.push('campaign_name = ?');  adsParams.push(campaign); }
  const adsWhere = adsConditions.length ? `WHERE ${adsConditions.join(' AND ')}` : '';

  // Sales sorgusu — tarih filtresi + channel filtresi
  const useChannelPerf = !!channel;
  const salesTable = useChannelPerf ? 'agg_channel_performance' : 'kpi_daily_sales';
  const salesConditions = [];
  const salesParams = [];
  if (dateFrom) { salesConditions.push('date >= ?'); salesParams.push(dateFrom); }
  if (dateTo)   { salesConditions.push('date <= ?'); salesParams.push(dateTo); }
  if (channel)  { salesConditions.push('channel_group = ?'); salesParams.push(channel); }
  const salesWhere = salesConditions.length ? `WHERE ${salesConditions.join(' AND ')}` : '';

  const [[traffic]] = await pool.execute(
    `SELECT SUM(sessions) AS total_sessions, SUM(total_users) AS total_users,
            SUM(conversions) AS total_conversions,
            SUM(bounce_rate * sessions) / NULLIF(SUM(sessions), 0) AS avg_bounce_rate,
            SUM(avg_session_duration * sessions) / NULLIF(SUM(sessions), 0) AS avg_session_duration,
            SUM(pages_per_session * sessions) / NULLIF(SUM(sessions), 0) AS avg_pages_per_session
     FROM ${trafficTable} ${trafficWhere}`,
    trafficParams
  );

  const [[ads]] = await pool.execute(
    `SELECT SUM(spend) AS total_spend, SUM(impressions) AS total_impressions,
            SUM(clicks) AS total_clicks,
            SUM(revenue) / NULLIF(SUM(spend), 0) AS overall_roas
     FROM kpi_daily_ads ${adsWhere}`,
    adsParams
  );

  let salesQuery = '';
  if (useChannelPerf) {
    salesQuery = `SELECT SUM(orders) AS total_orders, SUM(net_revenue) AS total_revenue,
                         0 AS new_customer_revenue,
                         0 AS returning_customer_revenue,
                         0 AS avg_refund_rate
                  FROM ${salesTable} ${salesWhere}`;
  } else {
    salesQuery = `SELECT SUM(total_orders) AS total_orders, SUM(net_revenue) AS total_revenue,
                         SUM(new_customer_revenue) AS new_customer_revenue,
                         SUM(returning_customer_revenue) AS returning_customer_revenue,
                         AVG(refund_rate) AS avg_refund_rate
                  FROM ${salesTable} ${salesWhere}`;
  }

  const [[sales]] = await pool.execute(salesQuery, salesParams);

  return { traffic, ads, sales };
}

module.exports = { getSummary };
