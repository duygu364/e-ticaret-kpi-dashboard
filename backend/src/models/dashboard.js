'use strict';

const { pool } = require('../config/database');

async function getTrend(dateFrom, dateTo, channel, campaign, device, city) {
  const useRawTraffic = !!(device || city);
  const trafficTable = useRawTraffic ? 'ga4_traffic' : 'kpi_daily_traffic';
  
  const conditions = [];
  const params = [];
  if (dateFrom) { conditions.push('date >= ?'); params.push(dateFrom); }
  if (dateTo)   { conditions.push('date <= ?'); params.push(dateTo); }
  if (channel)  { conditions.push(`${useRawTraffic ? 'session_default_channel_group' : 'channel_group'} = ?`); params.push(channel); }
  if (useRawTraffic) {
    if (device) { conditions.push('device_category = ?'); params.push(device); }
    if (city)   { conditions.push('city = ?');            params.push(city); }
  }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  // Kampanya filtresi ads alt sorgusuna uygulanır
  const adsConditions = [];
  const adsParams = [];
  if (dateFrom)  { adsConditions.push('date >= ?');        adsParams.push(dateFrom); }
  if (dateTo)    { adsConditions.push('date <= ?');        adsParams.push(dateTo); }
  if (campaign)  { adsConditions.push('campaign_name = ?'); adsParams.push(campaign); }
  const adsWhere = adsConditions.length ? `WHERE ${adsConditions.join(' AND ')}` : '';

  const useChannelPerf = !!channel;
  const salesTable = useChannelPerf ? 'agg_channel_performance' : 'kpi_daily_sales';
  const sCond = [];
  const sParams = [];
  if (channel) { sCond.push('channel_group = ?'); sParams.push(channel); }
  const sWhere = sCond.length ? `WHERE ${sCond.join(' AND ')}` : '';

  const [rows] = await pool.execute(
    `SELECT
       t.date,
       SUM(t.sessions)    AS sessions,
       SUM(t.total_users) AS users,
       SUM(t.conversions) AS conversions,
       SUM(t.bounce_rate * t.sessions) / NULLIF(SUM(t.sessions), 0) AS bounce_rate,
       SUM(t.pages_per_session * t.sessions) / NULLIF(SUM(t.sessions), 0) AS pages_per_session,
       s.net_revenue,
       s.total_orders,
       a.spend,
       a.revenue / NULLIF(a.spend, 0) AS roas
     FROM (
       SELECT date, SUM(sessions) AS sessions, SUM(total_users) AS total_users, SUM(conversions) AS conversions,
              SUM(bounce_rate*sessions)/NULLIF(SUM(sessions),0) AS bounce_rate,
              SUM(pages_per_session*sessions)/NULLIF(SUM(sessions),0) AS pages_per_session
       FROM ${trafficTable}
       ${where}
       GROUP BY date
     ) t
     LEFT JOIN (
       SELECT date, SUM(net_revenue) AS net_revenue, SUM(${useChannelPerf ? 'orders' : 'total_orders'}) AS total_orders
       FROM ${salesTable}
       ${sWhere}
       GROUP BY date
     ) s ON t.date = s.date
     LEFT JOIN (
       SELECT date, SUM(spend) AS spend, SUM(revenue) AS revenue
       FROM kpi_daily_ads ${adsWhere}
       GROUP BY date
     ) a ON t.date = a.date
     GROUP BY t.date, s.net_revenue, s.total_orders, a.spend, a.revenue
     ORDER BY t.date ASC`,
    [...params, ...sParams, ...adsParams]
  );

  return rows;
}

async function getChannelPerformance(dateFrom, dateTo, channel, { revenueMin, revenueMax, roasMin, roasMax, ordersMin, ordersMax } = {}) {
  const conditions = [];
  const params = [];
  if (dateFrom) { conditions.push('date >= ?');         params.push(dateFrom); }
  if (dateTo)   { conditions.push('date <= ?');         params.push(dateTo); }
  if (channel)  { conditions.push('channel_group = ?'); params.push(channel); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const having = [];
  const havingParams = [];
  if (revenueMin) { having.push('SUM(net_revenue) >= ?'); havingParams.push(Number(revenueMin)); }
  if (revenueMax) { having.push('SUM(net_revenue) <= ?'); havingParams.push(Number(revenueMax)); }
  if (roasMin)    { having.push('SUM(net_revenue) / NULLIF(SUM(spend), 0) >= ?'); havingParams.push(Number(roasMin)); }
  if (roasMax)    { having.push('SUM(net_revenue) / NULLIF(SUM(spend), 0) <= ?'); havingParams.push(Number(roasMax)); }
  if (ordersMin)  { having.push('SUM(orders) >= ?'); havingParams.push(Number(ordersMin)); }
  if (ordersMax)  { having.push('SUM(orders) <= ?'); havingParams.push(Number(ordersMax)); }
  const havingClause = having.length ? `HAVING ${having.join(' AND ')}` : '';

  const [rows] = await pool.execute(
    `SELECT
       channel_group,
       SUM(sessions)                                               AS sessions,
       SUM(total_users)                                            AS users,
       SUM(orders)                                                 AS orders,
       SUM(net_revenue)                                            AS revenue,
       SUM(spend)                                                  AS spend,
       SUM(net_revenue) / NULLIF(SUM(spend), 0)                   AS roas,
       SUM(orders) / NULLIF(SUM(sessions), 0)                     AS conversion_rate,
       SUM(net_revenue) / NULLIF(SUM(sessions), 0)                AS revenue_per_session,
       SUM(bounce_rate * sessions) / NULLIF(SUM(sessions), 0)     AS avg_bounce_rate,
       SUM(net_revenue) / NULLIF(SUM(orders), 0)                  AS avg_order_value
     FROM agg_channel_performance
     ${where}
     GROUP BY channel_group
     ${havingClause}
     ORDER BY revenue DESC`,
    [...params, ...havingParams]
  );

  return rows;
}

async function getPlatformPerformance(dateFrom, dateTo) {
  const conditions = [];
  const params = [];
  if (dateFrom) { conditions.push('date >= ?'); params.push(dateFrom); }
  if (dateTo)   { conditions.push('date <= ?'); params.push(dateTo); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const [rows] = await pool.execute(
    `SELECT
       platform,
       SUM(spend)                                   AS spend,
       SUM(impressions)                             AS impressions,
       SUM(clicks)                                  AS clicks,
       SUM(revenue)                                 AS revenue,
       SUM(revenue) / NULLIF(SUM(spend), 0)         AS roas,
       SUM(clicks) / NULLIF(SUM(impressions), 0)    AS ctr,
       SUM(spend) / NULLIF(SUM(clicks), 0)          AS cpc,
       COUNT(DISTINCT campaign_name)                AS campaign_count
     FROM kpi_daily_ads
     ${where}
     GROUP BY platform
     ORDER BY spend DESC`,
    params
  );

  return rows;
}

async function getCampaignPerformance(dateFrom, dateTo, campaign, platform, { revenueMin, revenueMax, roasMin, roasMax } = {}) {
  const conditions = [];
  const params = [];
  if (dateFrom)  { conditions.push('date >= ?');          params.push(dateFrom); }
  if (dateTo)    { conditions.push('date <= ?');          params.push(dateTo); }
  if (campaign)  { conditions.push('campaign_name = ?');  params.push(campaign); }
  if (platform)  { conditions.push('platform = ?');       params.push(platform); }
  const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const having = [];
  const havingParams = [];
  if (revenueMin) { having.push('SUM(revenue) >= ?'); havingParams.push(Number(revenueMin)); }
  if (revenueMax) { having.push('SUM(revenue) <= ?'); havingParams.push(Number(revenueMax)); }
  if (roasMin)    { having.push('SUM(revenue) / NULLIF(SUM(spend), 0) >= ?'); havingParams.push(Number(roasMin)); }
  if (roasMax)    { having.push('SUM(revenue) / NULLIF(SUM(spend), 0) <= ?'); havingParams.push(Number(roasMax)); }
  const havingClause = having.length ? `HAVING ${having.join(' AND ')}` : '';

  const [rows] = await pool.execute(
    `SELECT
       campaign_name,
       platform,
       SUM(spend)       AS spend,
       SUM(impressions) AS impressions,
       SUM(clicks)      AS clicks,
       SUM(revenue)     AS revenue,
       SUM(revenue) / NULLIF(SUM(spend), 0)      AS roas,
       SUM(clicks) / NULLIF(SUM(impressions), 0) AS ctr,
       SUM(spend) / NULLIF(SUM(clicks), 0)        AS cpc,
       SUM(revenue) / NULLIF(SUM(conversions), 0) AS avg_order_value
     FROM agg_campaign_performance
     ${where}
     GROUP BY campaign_name, platform
     ${havingClause}
     ORDER BY spend DESC`,
    [...params, ...havingParams]
  );

  return rows;
}

async function getFunnel(dateFrom, dateTo, channel) {
  // Traffic tablosu: channel filtresi uygulanır
  const trafficConditions = [];
  const trafficParams = [];
  if (dateFrom) { trafficConditions.push('date >= ?');         trafficParams.push(dateFrom); }
  if (dateTo)   { trafficConditions.push('date <= ?');         trafficParams.push(dateTo); }
  if (channel)  { trafficConditions.push('channel_group = ?'); trafficParams.push(channel); }
  const trafficWhere = trafficConditions.length ? `WHERE ${trafficConditions.join(' AND ')}` : '';

  // Ürün tabloları: channel/campaign kolonu yok — sadece tarih filtresi
  const dateConditions = [];
  const dateParams = [];
  if (dateFrom) { dateConditions.push('date >= ?'); dateParams.push(dateFrom); }
  if (dateTo)   { dateConditions.push('date <= ?'); dateParams.push(dateTo); }
  const dateWhere = dateConditions.length ? `WHERE ${dateConditions.join(' AND ')}` : '';

  const [[trafficRow]] = await pool.execute(
    `SELECT SUM(sessions) AS sessions, SUM(conversions) AS conversions
     FROM kpi_daily_traffic ${trafficWhere}`,
    trafficParams
  );

  const [itemRows] = await pool.execute(
    `SELECT
       SUM(items_viewed)        AS view_item,
       SUM(items_added_to_cart) AS add_to_cart,
       SUM(items_purchased)     AS purchase
     FROM agg_product_performance
     ${dateWhere}`,
    dateParams
  );

  const [[checkoutRow]] = await pool.execute(
    `SELECT SUM(items_checked_out) AS begin_checkout
     FROM ga4_item_interactions
     ${dateWhere}`,
    dateParams
  );

  const item = itemRows[0] || {};
  const steps = [
    { step: 1, name: 'session_start',  value: Number(trafficRow?.sessions || 0) },
    { step: 2, name: 'view_item',      value: Number(item.view_item || 0) },
    { step: 3, name: 'add_to_cart',    value: Number(item.add_to_cart || 0) },
    { step: 4, name: 'begin_checkout', value: Number(checkoutRow?.begin_checkout || 0) },
    { step: 5, name: 'purchase',       value: Number(item.purchase || 0) },
    { step: 6, name: 'conversion',     value: Number(trafficRow?.conversions || 0) },
  ];

  return steps.map((s, i) => ({
    ...s,
    rate: i === 0 ? 1 : steps[i - 1].value > 0 ? s.value / steps[i - 1].value : null,
  }));
}

module.exports = { getTrend, getChannelPerformance, getPlatformPerformance, getCampaignPerformance, getFunnel };
