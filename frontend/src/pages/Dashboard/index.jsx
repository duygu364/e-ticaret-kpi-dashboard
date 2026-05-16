import { useEffect, useState, useCallback, useMemo } from 'react';
import PageWrapper from '../../components/layout/PageWrapper';
import FilterPanel from '../../components/filters/FilterPanel';
import KpiCard from '../../components/kpi/KpiCard';
import LineChart from '../../components/charts/LineChart';
import { useFilters } from '../../hooks/useFilters';
import {
  getKpiSummary,
  getDashboardTrend,
  getChannelPerformance,
  getCampaignPerformance,
} from '../../services/api';
import {
  formatCurrency, formatCurrencyCompact, formatNumber, formatPercent,
  formatRoas,
} from '../../utils/format';
import { exportFullReport } from '../../utils/exportExcel';
import { getChannelColor, getChannelClass } from '../../utils/channelColors';

/* ── Sabitler ──────────────────────────────────────────────── */
const DASHBOARD_EXCEL_COLS = [
  { key: 'campaign_name', label: 'Kampanya' },
  { key: 'platform',      label: 'Platform' },
  { key: 'spend',         label: 'Harcama (₺)',  format: 'currency' },
  { key: 'revenue',       label: 'Ciro (₺)',     format: 'currency' },
  { key: 'roas',          label: 'ROAS',          format: 'decimal' },
  { key: 'impressions',   label: 'Gösterim',      format: 'integer' },
  { key: 'clicks',        label: 'Tıklama',       format: 'integer' },
  { key: 'ctr',           label: 'CTR',           format: 'percent' },
];

const CHANNEL_EXCEL_COLS = [
  { key: 'channel_group',   label: 'Kanal' },
  { key: 'sessions',        label: 'Oturum',        format: 'integer' },
  { key: 'orders',          label: 'Sipariş',        format: 'integer' },
  { key: 'revenue',         label: 'Ciro (₺)',       format: 'currency' },
  { key: 'spend',           label: 'Harcama (₺)',    format: 'currency' },
  { key: 'roas',            label: 'ROAS',           format: 'decimal' },
  { key: 'conversion_rate', label: 'Dönüşüm Oranı', format: 'percent' },
];

const MONTHS_TR = ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
const PERIOD_MONTHS = { '3M': 3, '6M': 6, '1Y': 12 };

const WIDGET_DEFS = [
  { key: 'kpi_cards',     label: 'KPI Kartları' },
  { key: 'charts_row',   label: 'Trend Grafikleri' },
  { key: 'insight_strip', label: 'Insight Özeti' },
  { key: 'channel_table', label: 'Kanal Tablosu' },
];

/* ── Yardımcı fonksiyonlar ─────────────────────────────────── */
function getPrevLabel(dateFrom, dateTo) {
  if (!dateFrom || !dateTo) return 'Önceki Dönem';
  const days = Math.round((new Date(dateTo) - new Date(dateFrom)) / (1000 * 60 * 60 * 24));
  if (days <= 7)   return 'Önceki Hafta';
  if (days <= 35)  return 'Önceki Ay';
  if (days <= 100) return 'Önceki Çeyrek';
  if (days <= 200) return 'Önceki 6 Ay';
  return 'Önceki Yıl';
}

function getPrevPeriodParams(dateFrom, dateTo) {
  if (!dateFrom || !dateTo) return null;
  const from = new Date(dateFrom);
  const to   = new Date(dateTo);
  const days = Math.round((to - from) / (1000 * 60 * 60 * 24));
  const prevTo   = new Date(from);
  prevTo.setDate(prevTo.getDate() - 1);
  const prevFrom = new Date(prevTo);
  prevFrom.setDate(prevFrom.getDate() - days);
  return {
    date_from: prevFrom.toISOString().split('T')[0],
    date_to:   prevTo.toISOString().split('T')[0],
  };
}

function calcTrend(current, previous) {
  const c = Number(current), p = Number(previous);
  if (!current || !previous || isNaN(c) || isNaN(p) || p === 0) return null;
  return (c - p) / Math.abs(p);
}

function formatMonth(yyyyMm) {
  const [year, mon] = yyyyMm.split('-');
  return `${MONTHS_TR[parseInt(mon, 10) - 1]} '${year.slice(2)}`;
}


function chColor(group)    { return getChannelColor(group);  }
function chTagClass(group) { return getChannelClass(group);   }

function byGroupKey(channels) {
  return channels.reduce((acc, ch) => {
    const g = (ch.channel_group || '').toLowerCase();
    if (g.includes('paid social') || g.includes('meta') || g.includes('facebook'))
      acc['meta'] = ch;
    else if (g.includes('paid search') || g.includes('google') || g.includes('cpc'))
      acc['google'] = ch;
    else if (g.includes('email'))
      acc['email'] = ch;
    else
      acc[g] = ch;
    return acc;
  }, {});
}

/* ── Icons ─────────────────────────────────────────────────── */
const DownloadIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
    <polyline points="7 10 12 15 17 10"/>
    <line x1="12" y1="15" x2="12" y2="3"/>
  </svg>
);


const EyeIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
);

/* ── Reklam KPI Kartı ──────────────────────────────────────── */
function RoasCard({ label, value, sub, color, loading, infoTooltip }) {
  const [showTip, setShowTip] = useState(false);

  if (loading) {
    return (
      <div className="kpi-card">
        <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: 'var(--color-gray-200)', borderRadius: 'var(--r-lg) var(--r-lg) 0 0' }} />
        <div className="skeleton" style={{ width: '40%', height: 9 }} />
        <div className="skeleton" style={{ width: '55%', height: 22, marginTop: 4 }} />
        <div className="skeleton" style={{ width: '70%', height: 9, marginTop: 4 }} />
      </div>
    );
  }

  return (
    <div className="kpi-card">
      <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: 3, background: color, borderRadius: 'var(--r-lg) var(--r-lg) 0 0' }} />

      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <p style={{ fontSize: 10, fontWeight: 700, letterSpacing: '.05em', textTransform: 'uppercase', color: 'var(--color-text-muted)' }}>
          {label}
        </p>
        {infoTooltip && (
          <span
            style={{ position: 'relative', display: 'inline-flex', cursor: 'default' }}
            onMouseEnter={() => setShowTip(true)}
            onMouseLeave={() => setShowTip(false)}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="var(--color-warning)" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
            </svg>
            {showTip && (
              <div style={{
                position: 'absolute', bottom: '100%', left: '50%', transform: 'translateX(-50%)',
                marginBottom: 6, background: 'var(--color-dark)', color: '#fff',
                fontSize: 11, fontWeight: 500, padding: '6px 10px', borderRadius: 6,
                whiteSpace: 'nowrap', zIndex: 100, pointerEvents: 'none',
                boxShadow: '0 2px 8px rgba(0,0,0,0.3)',
              }}>
                {infoTooltip}
                <div style={{ position: 'absolute', top: '100%', left: '50%', transform: 'translateX(-50%)', width: 0, height: 0, borderLeft: '5px solid transparent', borderRight: '5px solid transparent', borderTop: '5px solid var(--color-dark)' }} />
              </div>
            )}
          </span>
        )}
      </div>

      <p style={{ fontSize: 24, fontWeight: 700, letterSpacing: '-.03em', color: 'var(--color-text-primary)', fontVariantNumeric: 'tabular-nums', lineHeight: 1 }}>
        {(value == null || value === '—') ? '' : value}
      </p>

      {sub && (
        <p style={{ fontSize: 10, color: 'var(--color-text-muted)', marginTop: 2 }}>{sub}</p>
      )}
    </div>
  );
}

/* ── Kanal Tablosu ─────────────────────────────────────────── */
function SortIcon({ dir }) {
  if (!dir) return <span style={{ color: 'var(--color-text-muted)', marginLeft: 3, fontSize: 10 }}>↕</span>;
  return <span style={{ marginLeft: 3, fontSize: 10 }}>{dir === 'asc' ? '↑' : '↓'}</span>;
}

function ChannelTable({ channels, loading, onExport }) {
  const [sortKey, setSortKey] = useState('revenue');
  const [sortDir, setSortDir] = useState('desc');

  const handleSort = (key) => {
    if (sortKey === key) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortKey(key); setSortDir('desc'); }
  };

  const withDerived = channels.map(ch => {
    const rev    = Number(ch.revenue)  || 0;
    const orders = Number(ch.orders)   || 0;
    const sess   = Number(ch.sessions) || 0;
    return { ...ch, _rev: rev, _orders: orders, _sess: sess,
      _aov: orders > 0 ? rev / orders : null,
      _cvr: sess   > 0 ? (orders / sess) * 100 : null,
      _roas: Number(ch.roas) || null };
  });

  const sorted = [...withDerived].sort((a, b) => {
    const map = { channel_group: '_ch', sessions: '_sess', orders: '_orders',
      revenue: '_rev', aov: '_aov', cvr: '_cvr', roas: '_roas' };
    const k = map[sortKey] || sortKey;
    const va = a[k] ?? (typeof a[k] === 'string' ? '' : -Infinity);
    const vb = b[k] ?? (typeof b[k] === 'string' ? '' : -Infinity);
    const cmp = typeof va === 'string' ? va.localeCompare(vb, 'tr') : (va - vb);
    return sortDir === 'asc' ? cmp : -cmp;
  });

  const maxRevenue   = Math.max(...channels.map(c => Number(c.revenue) || 0), 1);
  const totalRevenue = channels.reduce((s, c) => s + (Number(c.revenue) || 0), 0);
  const totalOrders  = channels.reduce((s, c) => s + (Number(c.orders)  || 0), 0);
  const totalSessions= channels.reduce((s, c) => s + (Number(c.sessions)|| 0), 0);

  if (loading) {
    return (
      <div className="table-card">
        <div className="table-card-header">
          <div>
            <div className="skeleton" style={{ width: 140, height: 13 }} />
            <div className="skeleton" style={{ width: 100, height: 10, marginTop: 4 }} />
          </div>
        </div>
        <div style={{ padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 8 }}>
          {[...Array(4)].map((_, i) => (
            <div key={i} className="skeleton" style={{ height: 32 }} />
          ))}
        </div>
      </div>
    );
  }

  if (!channels.length) {
    return (
      <div className="table-card">
        <div className="table-card-header">
          <div>
            <p className="card-title">Kanal Performansı</p>
            <p className="card-subtitle">Bu dönem için veri bulunamadı</p>
          </div>
        </div>
      </div>
    );
  }

  const totalAov = totalOrders > 0 ? totalRevenue / totalOrders : null;
  const totalCvr = totalSessions > 0 ? (totalOrders / totalSessions) * 100 : null;

  return (
    <div className="table-card">
      <div className="table-card-header">
        <div>
          <p className="card-title">Kanal Performansı</p>
          <p className="card-subtitle">{channels.length} kanal · gelire göre</p>
        </div>
        <div style={{ display: 'flex', gap: 6 }}>
          <button className="btn btn-secondary btn-xs" style={{ gap: 4 }} onClick={onExport}>
            <DownloadIcon /> Dışa Aktar
          </button>
        </div>
      </div>
      <div style={{ overflowX: 'auto' }}>
        <table className="ds-table" style={{ fontSize: 12 }}>
          <thead>
            <tr>
              {[
                { key: 'channel_group', label: 'Kanal',      align: 'left'  },
                { key: 'sessions',      label: 'Oturum',     align: 'right' },
                { key: 'orders',        label: 'Sipariş',    align: 'right' },
                { key: 'revenue',       label: 'Ciro',       align: 'right' },
                { key: 'revenue_share', label: 'Gelir Payı', align: 'right', sortable: false },
                { key: 'aov',           label: 'Ort. Sepet', align: 'right' },
                { key: 'cvr',           label: 'CVR',        align: 'right' },
                { key: 'roas',          label: 'ROAS',       align: 'right' },
              ].map(col => (
                <th
                  key={col.key}
                  style={{ textAlign: col.align, cursor: col.sortable === false ? 'default' : 'pointer', userSelect: 'none' }}
                  onClick={() => col.sortable !== false && handleSort(col.key)}
                >
                  {col.label}
                  {col.sortable !== false && <SortIcon dir={sortKey === col.key ? sortDir : null} />}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((ch, i) => {
              const { _rev: rev, _orders: orders, _sess: sess, _aov: chAov, _cvr: chCvr, _roas: roas } = ch;
              const share = totalRevenue > 0 ? (rev / totalRevenue * 100).toFixed(1) : '0';
              return (
                <tr key={i}>
                  <td>
                    <span className={`chtag ${chTagClass(ch.channel_group)}`}>
                      ● {ch.channel_group}
                    </span>
                  </td>
                  <td className="table-cell-numeric" style={{ color: 'var(--color-text-secondary)' }}>
                    {formatNumber(sess)}
                  </td>
                  <td className="table-cell-numeric" style={{ fontWeight: 600 }}>
                    {formatNumber(orders)}
                  </td>
                  <td className="table-cell-numeric" style={{ fontWeight: 700 }}>
                    {formatCurrency(rev)}
                  </td>
                  <td className="table-cell-numeric">
                    <div style={{ display: 'flex', alignItems: 'center', gap: 5, justifyContent: 'flex-end' }}>
                      <span style={{ fontSize: 10, color: 'var(--color-text-muted)', minWidth: 30, textAlign: 'right' }}>
                        {share}%
                      </span>
                      <div className="mini-bar-bg">
                        <div className="mini-bar" style={{ width: `${(rev / maxRevenue) * 100}%`, background: chColor(ch.channel_group) }} />
                      </div>
                    </div>
                  </td>
                  <td className="table-cell-numeric" style={{ color: 'var(--color-text-secondary)' }}>
                    {chAov != null ? formatCurrency(chAov) : '—'}
                  </td>
                  <td className="table-cell-numeric" style={{ color: 'var(--color-text-secondary)' }}>
                    {chCvr != null ? formatPercent(chCvr / 100) : '—'}
                  </td>
                  <td className="table-cell-numeric">
                    {roas != null && roas > 0
                      ? <span className={roas >= 5 ? 'roas-good' : 'roas-ok'}>{formatRoas(roas)}</span>
                      : <span
                          style={{ color: 'var(--color-text-muted)', borderBottom: '1px dashed var(--color-border)' }}
                          title="Organik kanal — reklam harcaması içermez, ROAS hesaplanamaz"
                        >N/A</span>
                    }
                  </td>
                </tr>
              );
            })}
          </tbody>
          {/* Toplam satırı */}
          <tfoot>
            <tr style={{ borderTop: '2px solid var(--color-border)', background: 'var(--color-gray-50)' }}>
              <td style={{ fontSize: 11, fontWeight: 700, padding: '8px 16px', color: 'var(--color-text-secondary)' }}>
                Toplam
              </td>
              <td className="table-cell-numeric" style={{ fontSize: 11, fontWeight: 600, padding: '8px 16px', color: 'var(--color-text-secondary)' }}>
                {formatNumber(totalSessions)}
              </td>
              <td className="table-cell-numeric" style={{ fontSize: 11, fontWeight: 700, padding: '8px 16px' }}>
                {formatNumber(totalOrders)}
              </td>
              <td className="table-cell-numeric" style={{ fontSize: 11, fontWeight: 700, padding: '8px 16px' }}>
                {formatCurrency(totalRevenue)}
              </td>
              <td className="table-cell-numeric" style={{ fontSize: 11, padding: '8px 16px', color: 'var(--color-text-muted)' }}>
                100%
              </td>
              <td className="table-cell-numeric" style={{ fontSize: 11, padding: '8px 16px', color: 'var(--color-text-secondary)' }}>
                {totalAov != null ? `${formatCurrency(totalAov)} ort.` : '—'}
              </td>
              <td className="table-cell-numeric" style={{ fontSize: 11, padding: '8px 16px', color: 'var(--color-text-secondary)' }}>
                {totalCvr != null ? `${formatPercent(totalCvr / 100)} ort.` : '—'}
              </td>
              <td className="table-cell-numeric" style={{ padding: '8px 16px', color: 'var(--color-text-muted)' }}>—</td>
            </tr>
          </tfoot>
        </table>
      </div>
    </div>
  );
}

/* ── Dashboard ─────────────────────────────────────────────── */
export default function Dashboard() {
  const { apiParams, setFilter } = useFilters();

  const [kpi,           setKpi]           = useState(null);
  const [kpiPrev,       setKpiPrev]       = useState(null);
  const [trend,         setTrend]         = useState([]);
  const [channels,      setChannels]      = useState([]);
  const [campaigns,     setCampaigns]     = useState([]);
  const [trendPeriod,   setTrendPeriod]   = useState(null); // null = seçili dönem, '3M'/'6M'/'1Y' = tarihsel bağlam

  const [loadingKpi,     setLoadingKpi]     = useState(true);
  const [loadingTrend,   setLoadingTrend]   = useState(true);
  const [loadingChannel, setLoadingChannel] = useState(true);
  const [, setLoadingCampaign] = useState(true);
  const [loadingReport,  setLoadingReport]  = useState(false);

  const [hiddenWidgets, setHiddenWidgets] = useState(() => {
    try {
      const s = localStorage.getItem('dashboard_hidden_widgets');
      return s ? new Set(JSON.parse(s)) : new Set();
    } catch { return new Set(); }
  });
  const [showWidgetPanel, setShowWidgetPanel] = useState(false);

  /* Trend parametreleri:
     - trendPeriod null  → kullanıcının seçtiği tarih aralığını aynen kullan
     - trendPeriod 3M/6M/1Y → date_to'dan geriye o kadar git (tarihsel bağlam) */
  const trendApiParams = useMemo(() => {
    if (!apiParams.date_to) return {};
    if (trendPeriod === null) {
      return { ...apiParams };
    }
    const months = PERIOD_MONTHS[trendPeriod];
    const end = new Date(apiParams.date_to);
    const start = new Date(end);
    start.setMonth(start.getMonth() - months);
    start.setDate(1);
    const p = { date_from: start.toISOString().split('T')[0], date_to: apiParams.date_to };
    if (apiParams.channel)  p.channel  = apiParams.channel;
    if (apiParams.campaign) p.campaign = apiParams.campaign;
    if (apiParams.device)   p.device   = apiParams.device;
    if (apiParams.city)     p.city     = apiParams.city;
    return p;
  }, [trendPeriod, apiParams.date_from, apiParams.date_to, apiParams.channel, apiParams.campaign, apiParams.device, apiParams.city]); // eslint-disable-line react-hooks/exhaustive-deps

  const fetchAll = useCallback(async () => {
    setLoadingKpi(true);
    setLoadingChannel(true);
    setLoadingCampaign(true);

    const prevParams = getPrevPeriodParams(apiParams.date_from, apiParams.date_to);

    const [kpiRes, kpiPrevRes, channelRes, campaignRes] = await Promise.allSettled([
      getKpiSummary(apiParams),
      prevParams ? getKpiSummary(prevParams) : Promise.resolve(null),
      getChannelPerformance(apiParams),
      getCampaignPerformance(apiParams),
    ]);

    if (kpiRes.status === 'fulfilled')                         setKpi(kpiRes.value.data.data);
    if (kpiPrevRes.status === 'fulfilled' && kpiPrevRes.value) setKpiPrev(kpiPrevRes.value.data.data);
    else                                                        setKpiPrev(null);
    setLoadingKpi(false);

    if (channelRes.status === 'fulfilled')  setChannels(channelRes.value.data.data.rows ?? []);
    setLoadingChannel(false);

    if (campaignRes.status === 'fulfilled') setCampaigns(campaignRes.value.data.data.rows ?? []);
    setLoadingCampaign(false);
  }, [apiParams]);

  const fetchTrend = useCallback(async () => {
    if (!trendApiParams.date_to) return;
    setLoadingTrend(true);
    try {
      const res = await getDashboardTrend(trendApiParams);
      setTrend(res.data.data.rows ?? []);
    } catch {
      setTrend([]);
    } finally {
      setLoadingTrend(false);
    }
  }, [trendApiParams]);

  useEffect(() => { fetchAll(); }, [fetchAll]);
  useEffect(() => { fetchTrend(); }, [fetchTrend]);

  /* Tarih aralığı değişince trend sekmesini "Seçili"ye sıfırla */
  useEffect(() => { setTrendPeriod(null); }, [apiParams.date_from, apiParams.date_to]); // eslint-disable-line react-hooks/exhaustive-deps

  const toggleWidget = (key) => {
    setHiddenWidgets(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      localStorage.setItem('dashboard_hidden_widgets', JSON.stringify([...next]));
      return next;
    });
  };

  const resetWidgets = () => {
    setHiddenWidgets(new Set());
    localStorage.removeItem('dashboard_hidden_widgets');
  };

  /* ── Trend verisini aylık ve günlük grupla ── */
  const { trendByMonth, trendByDay, trendAgg } = useMemo(() => {
    const byMonth = {};
    const byDay   = {};
    trend.forEach(r => {
      const d     = (r.date ?? '').toString().split('T')[0];
      const month = d.slice(0, 7);
      if (!byMonth[month]) byMonth[month] = { date: month, sessions: 0, net_revenue: 0, spend: 0, total_orders: 0 };
      byMonth[month].sessions    += Number(r.sessions)     || 0;
      byMonth[month].net_revenue += Number(r.net_revenue)  || 0;
      byMonth[month].spend       += Number(r.spend)        || 0;
      byMonth[month].total_orders+= Number(r.total_orders) || 0;
      if (!byDay[d]) byDay[d] = { date: d, sessions: 0, net_revenue: 0, spend: 0, total_orders: 0 };
      byDay[d].sessions    += Number(r.sessions)     || 0;
      byDay[d].net_revenue += Number(r.net_revenue)  || 0;
      byDay[d].spend       += Number(r.spend)        || 0;
      byDay[d].total_orders+= Number(r.total_orders) || 0;
    });
    return {
      trendByMonth: byMonth,
      trendByDay:   byDay,
      trendAgg:     Object.values(byMonth).sort((a, b) => a.date.localeCompare(b.date)),
    };
  }, [trend]);

  /* ── Dönem filtresini uygula ── */
  const { trendFiltered, trendLabels, trendRevenue, trendSpend, trendOrders, useDaily, periodTotal, periodLabel, trendFooter } = useMemo(() => {
    const months = trendPeriod ? PERIOD_MONTHS[trendPeriod] : null;
    const aggMonthly = months ? trendAgg.slice(-months) : trendAgg;
    const daily = !trendPeriod && aggMonthly.length <= 1;
    const filtered = daily
      ? Object.values(trendByDay).sort((a, b) => a.date.localeCompare(b.date))
      : aggMonthly;
    const labels = filtered.map(r => {
      if (daily) {
        const [, m, d] = r.date.split('-');
        return `${parseInt(d)} ${MONTHS_TR[parseInt(m) - 1]}`;
      }
      return formatMonth(r.date);
    });
    const revenue = filtered.map(r => r.net_revenue);
    const total   = revenue.reduce((s, v) => s + v, 0);
    const pLabel  = trendPeriod === '3M' ? '3 aylık' : trendPeriod === '6M' ? '6 aylık' : trendPeriod === '1Y' ? 'Yıllık' : daily ? 'Günlük' : 'Dönem';
    return {
      trendFiltered: filtered,
      trendLabels:   labels,
      trendRevenue:  revenue,
      trendSpend:    filtered.map(r => r.spend),
      trendOrders:   filtered.map(r => r.total_orders),
      useDaily:      daily,
      periodTotal:   total,
      periodLabel:   pLabel,
      trendFooter:   total > 0 ? `${pLabel} toplam: ${formatCurrency(total)}` : undefined,
    };
  }, [trendAgg, trendByDay, trendPeriod]);

  function yTickCurrency(v) {
    if (v >= 1_000_000) return `₺${(v / 1_000_000).toFixed(1)}M`;
    if (v >= 1_000)     return `₺${Math.round(v / 1_000)}K`;
    return `₺${v}`;
  }

  /* ── KPI hesapları ── */
  const { t, p, trends, aov, aovPrev, cvr, cvrPrev } = useMemo(() => {
    const cur  = kpi     ?? {};
    const prev = kpiPrev ?? {};

    const totalRev  = cur.sales?.total_revenue;
    const totalOrd  = cur.sales?.total_orders;
    const totalSess = cur.traffic?.total_sessions;

    const aov     = totalRev && totalOrd  ? totalRev / totalOrd : null;
    const aovPrev = prev.sales?.total_revenue && prev.sales?.total_orders
                    ? prev.sales.total_revenue / prev.sales.total_orders : null;
    const cvr     = totalOrd && totalSess ? (totalOrd / totalSess) * 100 : null;
    const cvrPrev = prev.sales?.total_orders && prev.traffic?.total_sessions
                    ? (prev.sales.total_orders / prev.traffic.total_sessions) * 100 : null;

    return {
      t: cur,
      p: prev,
      aov,
      aovPrev,
      cvr,
      cvrPrev,
      trends: {
        revenue:  calcTrend(cur.sales?.total_revenue,    prev.sales?.total_revenue),
        orders:   calcTrend(cur.sales?.total_orders,     prev.sales?.total_orders),
        aov:      calcTrend(aov,                         aovPrev),
        cvr:      calcTrend(cvr,                         cvrPrev),
        roas:     calcTrend(cur.ads?.overall_roas,       prev.ads?.overall_roas),
        sessions: calcTrend(cur.traffic?.total_sessions, prev.traffic?.total_sessions),
        spend:    calcTrend(cur.ads?.total_spend,        prev.ads?.total_spend),
      },
    };
  }, [kpi, kpiPrev]);

  /* ── Kanal bazlı ROAS ── */
  const byGroup    = byGroupKey(channels);
  const metaRoas   = byGroup['meta']?.roas;
  const googleRoas = byGroup['google']?.roas;

  /* ── Channel filtresi aktifse ── */
  const channelKpi = apiParams.channel && channels.length === 1 ? channels[0] : null;


  /* ── Period tabs (LineChart actions) ── */
  const periodTabs = (
    <div className="period-tabs">
      <button
        className={`ptab${trendPeriod === null ? ' active' : ''}`}
        onClick={() => setTrendPeriod(null)}
      >
        Seçili
      </button>
      {Object.keys(PERIOD_MONTHS).map(p => (
        <button
          key={p}
          className={`ptab${trendPeriod === p ? ' active' : ''}`}
          onClick={() => setTrendPeriod(p)}
        >
          {p === '3M' ? '3A' : p === '6M' ? '6A' : '1Y'}
        </button>
      ))}
    </div>
  );

  /* ── Rapor ── */
  const handleFullReport = () => {
    setLoadingReport(true);
    try {
      const prevLabel = getPrevLabel(apiParams.date_from, apiParams.date_to);
      const kpiRows = [
        { label: 'Toplam Ciro (₺)',    value: t.sales?.total_revenue != null ? Number(t.sales.total_revenue) : null, prevValue: p.sales?.total_revenue != null ? Number(p.sales.total_revenue) : null, format: 'currency' },
        { label: 'Sipariş Sayısı',     value: t.sales?.total_orders  != null ? Number(t.sales.total_orders)  : null, prevValue: p.sales?.total_orders  != null ? Number(p.sales.total_orders)  : null, format: 'integer'  },
        { label: 'Ort. Sepet (₺)',     value: aov    != null ? Number(aov)    : null, prevValue: aovPrev != null ? Number(aovPrev) : null, format: 'currency' },
        { label: `Dönüşüm Oranı (${prevLabel})`, value: cvr    != null ? Number(cvr) / 100    : null, prevValue: cvrPrev != null ? Number(cvrPrev) / 100 : null, format: 'percent'  },
        { label: 'Genel ROAS',         value: t.ads?.overall_roas != null ? Number(t.ads.overall_roas) : null, prevValue: p.ads?.overall_roas != null ? Number(p.ads.overall_roas) : null, format: 'decimal'  },
        { label: 'Toplam Harcama (₺)', value: t.ads?.total_spend  != null ? Number(t.ads.total_spend)  : null, prevValue: p.ads?.total_spend  != null ? Number(p.ads.total_spend)  : null, format: 'currency' },
      ];

      // Aylık trend verisi — grafikteki ham data
      const trendCols = [
        { key: 'date',         label: 'Ay',              format: 'month'    },
        { key: 'net_revenue',  label: 'Net Ciro (₺)',    format: 'currency' },
        { key: 'spend',        label: 'Reklam Harc. (₺)',format: 'currency' },
        { key: 'total_orders', label: 'Sipariş',         format: 'integer'  },
        { key: 'sessions',     label: 'Oturum',          format: 'integer'  },
      ];

      exportFullReport(
        [
          { data: channels,     columns: CHANNEL_EXCEL_COLS,   sheetName: 'Kanal Analizi'    },
          { data: campaigns,    columns: DASHBOARD_EXCEL_COLS, sheetName: 'Kampanya Analizi' },
          { data: trendAgg,     columns: trendCols,            sheetName: 'Aylık Trend'      },
        ],
        'tam_rapor',
        {
          filters: apiParams,
          reportName: 'Tam Dashboard Raporu',
          kpiRows,
        }
      );
    } catch (_) {
      alert('Rapor oluşturulurken hata oluştu.');
    }
    setLoadingReport(false);
  };

  const handleChannelExport = () => {
    exportFullReport(
      [{ data: channels, columns: CHANNEL_EXCEL_COLS, sheetName: 'Kanal Analizi' }],
      'kanal_analizi',
      { filters: apiParams, reportName: 'Kanal Analizi Raporu' }
    );
  };

  const dashboardActions = (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <button
        onClick={() => setShowWidgetPanel(p => !p)}
        className={`btn btn-secondary btn-sm${showWidgetPanel ? ' active' : ''}`}
        style={{ gap: 5, position: 'relative' }}
        title="Görünümü Özelleştir"
      >
        <EyeIcon /> Görünümü Özelleştir
        {hiddenWidgets.size > 0 && (
          <span style={{
            display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
            width: 16, height: 16, borderRadius: '50%',
            background: 'var(--color-brand)', color: '#fff',
            fontSize: 9, fontWeight: 700, marginLeft: 2,
          }}>{hiddenWidgets.size}</span>
        )}
      </button>
      <button
        onClick={handleFullReport}
        disabled={loadingReport}
        className="btn btn-primary btn-sm"
      >
        <DownloadIcon />
        {loadingReport ? 'Hazırlanıyor…' : 'Rapor İndir'}
      </button>
    </div>
  );

  return (
    <PageWrapper title="Dashboard" actions={dashboardActions}>

      {/* Filtre Paneli */}
      <div style={{ marginBottom: 16 }}>
        <FilterPanel show={['date', 'channel']} />
      </div>

      {/* Widget Görünürlük Paneli */}
      {showWidgetPanel && (
        <div style={{
          background: 'var(--color-bg-card)',
          border: '1px solid var(--color-border)',
          borderRadius: 10,
          padding: '12px 16px',
          marginBottom: 16,
          display: 'flex',
          flexWrap: 'wrap',
          gap: 8,
          alignItems: 'center',
        }}>
          <span style={{
            fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)',
            textTransform: 'uppercase', letterSpacing: '.05em', marginRight: 4, whiteSpace: 'nowrap',
          }}>
            Widgetlar
          </span>
          {WIDGET_DEFS.map(w => {
            const isHidden = hiddenWidgets.has(w.key);
            return (
              <button
                key={w.key}
                onClick={() => toggleWidget(w.key)}
                style={{
                  display: 'flex', alignItems: 'center', gap: 5,
                  padding: '4px 12px', borderRadius: 6,
                  fontSize: 12, fontWeight: 600,
                  border: `1px solid ${isHidden ? 'var(--color-border)' : 'var(--color-success)'}`,
                  background: isHidden ? 'var(--color-bg-page)' : 'var(--color-success-bg)',
                  color: isHidden ? 'var(--color-text-muted)' : 'var(--color-success)',
                  cursor: 'pointer', transition: 'all .15s',
                }}
              >
                {isHidden ? '○' : '●'} {w.label}
              </button>
            );
          })}
          {hiddenWidgets.size > 0 && (
            <button
              onClick={resetWidgets}
              style={{
                marginLeft: 'auto', padding: '4px 12px', borderRadius: 6,
                fontSize: 11, fontWeight: 600,
                border: '1px solid var(--color-border)',
                background: 'transparent', color: 'var(--color-text-muted)', cursor: 'pointer',
              }}
            >
              Tümünü Göster
            </button>
          )}
        </div>
      )}

      {/* Kanal filtresi aktif uyarısı */}
      {channelKpi && (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 8,
          padding: '7px 12px', marginBottom: 14,
          background: 'var(--color-brand-muted)',
          border: '1px solid rgba(238,52,35,.2)',
          borderRadius: 'var(--r-md)',
          fontSize: 12,
          color: 'var(--color-text-secondary)',
        }}>
          <span style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--color-brand)', display: 'inline-block', flexShrink: 0 }} />
          KPI kartları <strong style={{ color: 'var(--color-text-primary)', margin: '0 3px' }}>{apiParams.channel}</strong> kanalına göre filtrelenmiştir.
          <button
            onClick={() => setFilter('channel', '')}
            style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', fontSize: 11, color: 'var(--color-text-muted)' }}
          >
            Temizle ×
          </button>
        </div>
      )}

      {/* ── KPI Kartları — 4 satış + 2 reklam ── */}
      {!hiddenWidgets.has('kpi_cards') && (
        <>
          <div className="grid-4col" style={{ marginBottom: 10 }}>
            <KpiCard
              color="var(--color-data-revenue)"
              label="Toplam Ciro"
              value={formatCurrencyCompact(channelKpi ? channelKpi.revenue : t.sales?.total_revenue)}
              trend={channelKpi ? null : trends.revenue}
              prevValue={p.sales?.total_revenue != null ? formatCurrency(p.sales.total_revenue) : null}
              prevLabel={getPrevLabel(apiParams.date_from, apiParams.date_to)}
              loading={loadingKpi || loadingChannel}
            />
            <KpiCard
              color="var(--color-data-traffic)"
              label="Sipariş Sayısı"
              value={formatNumber(channelKpi ? channelKpi.orders : t.sales?.total_orders)}
              trend={channelKpi ? null : trends.orders}
              prevValue={p.sales?.total_orders != null ? formatNumber(p.sales.total_orders) : null}
              prevLabel={getPrevLabel(apiParams.date_from, apiParams.date_to)}
              loading={loadingKpi || loadingChannel}
            />
            <KpiCard
              color="var(--color-data-ads)"
              label="Ort. Sepet Değeri"
              value={aov != null ? formatCurrency(aov) : '—'}
              trend={trends.aov}
              prevValue={aovPrev != null ? formatCurrency(aovPrev) : null}
              prevLabel={getPrevLabel(apiParams.date_from, apiParams.date_to)}
              loading={loadingKpi}
            />
            <KpiCard
              color="var(--color-data-conversion)"
              label="Dönüşüm Oranı"
              value={cvr != null ? formatPercent(cvr / 100) : '—'}
              trend={trends.cvr}
              prevValue={cvrPrev != null ? formatPercent(cvrPrev / 100) : null}
              prevLabel={getPrevLabel(apiParams.date_from, apiParams.date_to)}
              loading={loadingKpi}
            />
          </div>
          <div className="grid-2col" style={{ marginBottom: 20 }}>
            <RoasCard
              label="Genel ROAS"
              value={formatRoas(channelKpi ? channelKpi.roas : t.ads?.overall_roas)}
              sub={`Meta ${metaRoas ? formatRoas(Number(metaRoas)) : '—'} · Google ${googleRoas ? formatRoas(Number(googleRoas)) : '—'}`}
              color="var(--color-data-roas)"
              loading={loadingKpi || loadingChannel}
              infoTooltip={apiParams.channel && !channelKpi ? 'Platform bazlı, kanal filtresinden etkilenmez' : undefined}
            />
            <RoasCard
              label="Toplam Reklam Harc."
              value={formatCurrencyCompact(channelKpi ? channelKpi.spend : t.ads?.total_spend)}
              sub={`Meta ${byGroup['meta']?.spend ? formatCurrency(Number(byGroup['meta'].spend)) : '—'} · Google ${byGroup['google']?.spend ? formatCurrency(Number(byGroup['google'].spend)) : '—'}`}
              color="var(--color-data-ads)"
              loading={loadingKpi || loadingChannel}
              infoTooltip={apiParams.channel && !channelKpi ? 'Platform bazlı, kanal filtresinden etkilenmez' : undefined}
            />
          </div>
        </>
      )}

      {/* ── Trend Grafikleri — 2 yan yana ── */}
      {!hiddenWidgets.has('charts_row') && (
        <div className="grid-2col" style={{ marginBottom: 20 }}>
          <LineChart
            title="Gelir & Gider Trendi"
            subtitle="Net gelir (sol eksen) · Reklam harcaması (sağ eksen)"
            actions={periodTabs}
            labels={trendLabels}
            datasets={[
              { label: 'Net Gelir (₺)',      data: trendRevenue, color: '#2563EB', fill: true },
              { label: 'Reklam Harc. (₺)',   data: trendSpend,   color: '#F79009' },
            ]}
            height={220}
            loading={loadingTrend}
            yTickFormatter={yTickCurrency}
            y2Formatter={yTickCurrency}
            dualY
            footer={trendFooter}
          />
          <LineChart
            title="Sipariş Adedi Trendi"
            subtitle="Aylık sipariş sayısı"
            labels={trendLabels}
            datasets={[
              { label: 'Sipariş', data: trendOrders, color: '#12B76A', fill: true },
            ]}
            height={220}
            loading={loadingTrend}
            yTickFormatter={v => formatNumber(v)}
          />
        </div>
      )}

      {/* ── Insight Şeridi ── */}
      {!hiddenWidgets.has('insight_strip') && (() => {
        const paidChannels = channels.filter(c => Number(c.spend) > 0);
        const bestChannel  = paidChannels.sort((a, b) => Number(b.roas) - Number(a.roas))[0];
        const totalSpend   = channels.reduce((s, c) => s + (Number(c.spend) || 0), 0);
        const totalRev     = channels.reduce((s, c) => s + (Number(c.revenue) || 0), 0);
        const costRatio    = totalRev > 0 ? (totalSpend / totalRev * 100).toFixed(1) : null;
        const drops = [
          { label: 'Ciro',         trend: trends.revenue },
          { label: 'Sipariş',      trend: trends.orders },
          { label: 'Dönüşüm Oranı',trend: trends.cvr },
          { label: 'ROAS',         trend: trends.roas },
        ].filter(d => d.trend != null && d.trend < 0).sort((a, b) => a.trend - b.trend);
        const worstDrop = drops[0];
        return (
          <div className="grid-3col" style={{ marginBottom: 20 }}>
            <div style={{ background: 'var(--color-success-bg)', border: '1px solid var(--color-success)', borderRadius: 10, padding: '14px 18px' }}>
              <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--color-success)', marginBottom: 6 }}>En Verimli Kanal</p>
              {bestChannel ? (
                <>
                  <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--color-text-primary)' }}>{bestChannel.channel_group}</p>
                  <p style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 3 }}>ROAS {formatRoas(Number(bestChannel.roas))}</p>
                </>
              ) : (
                <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Ücretli kanal verisi yok</p>
              )}
            </div>
            <div style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 10, padding: '14px 18px' }}>
              <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--color-text-muted)', marginBottom: 6 }}>Gelir / Gider Dengesi</p>
              {costRatio != null ? (
                <>
                  <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--color-text-primary)' }}>%{costRatio}</p>
                  <p style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 3 }}>Reklam maliyetinin ciro içindeki payı</p>
                </>
              ) : (
                <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Veri yok</p>
              )}
            </div>
            <div style={{ background: worstDrop ? 'var(--color-danger-bg)' : 'var(--color-bg-card)', border: `1px solid ${worstDrop ? 'var(--color-danger)' : 'var(--color-border)'}`, borderRadius: 10, padding: '14px 18px' }}>
              <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: worstDrop ? 'var(--color-danger)' : 'var(--color-text-muted)', marginBottom: 6 }}>
                {worstDrop ? '⚠ Dikkat Sinyali' : 'Durum'}
              </p>
              {worstDrop ? (
                <>
                  <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--color-text-primary)' }}>{worstDrop.label}</p>
                  <p style={{ fontSize: 12, color: 'var(--color-danger)', marginTop: 3 }}>↓ {Math.abs(worstDrop.trend * 100).toFixed(1)}% önceki döneme göre</p>
                </>
              ) : (
                <>
                  <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--color-success)' }}>Tüm Metrikler İyi</p>
                  <p style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 3 }}>Önceki döneme göre düşüş yok</p>
                </>
              )}
            </div>
          </div>
        );
      })()}

      {/* ── Kanal Performans Tablosu ── */}
      {!hiddenWidgets.has('channel_table') && (
        <ChannelTable
          channels={channels}
          loading={loadingChannel}
          onExport={handleChannelExport}
        />
      )}

    </PageWrapper>
  );
}
