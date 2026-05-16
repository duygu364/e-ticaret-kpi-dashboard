import { useEffect, useState, useCallback, useMemo } from 'react';
import PageWrapper from '../../components/layout/PageWrapper';
import FilterPanel from '../../components/filters/FilterPanel';
import DonutChart from '../../components/charts/DonutChart';
import BarChart from '../../components/charts/BarChart';
import ScatterChart from '../../components/charts/ScatterChart';
import DataTable from '../../components/tables/DataTable';
import { useFilters } from '../../hooks/useFilters';
import { getChannelPerformance } from '../../services/api';
import { formatCurrency, formatCurrencyCompact, formatNumber, formatPercent, formatRoas } from '../../utils/format';
import { exportFullReport } from '../../utils/exportExcel';
import { getChannelColor } from '../../utils/channelColors';

const EXCEL_COLS = [
  { key: 'channel_group',   label: 'Kanal' },
  { key: 'sessions',        label: 'Oturum',          format: 'integer' },
  { key: 'users',           label: 'Kullanıcı',        format: 'integer' },
  { key: 'orders',          label: 'Sipariş',          format: 'integer' },
  { key: 'revenue',         label: 'Ciro (₺)',         format: 'currency' },
  { key: 'avg_order_value', label: 'Ort. Sepet (₺)',   format: 'currency' },
  { key: 'spend',           label: 'Harcama (₺)',      format: 'currency' },
  { key: 'roas',            label: 'ROAS',             format: 'decimal' },
  { key: 'conversion_rate', label: 'Dönüşüm Oranı',   format: 'percent' },
  { key: 'avg_bounce_rate', label: 'Hemen Çıkma',      format: 'percent' },
];

const WIDGET_DEFS = [
  { key: 'kpi_cards',     label: 'KPI Kartları' },
  { key: 'charts_row',   label: 'Kanal Dağılımı & ROAS' },
  { key: 'organic_chart', label: 'Organik Kanallar' },
  { key: 'channel_table', label: 'Kanal Tablosu' },
];

const EyeIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
);

function fmtK(v) {
  const n = Number(v);
  if (!n) return '₺0';
  if (n >= 1_000_000) return `₺${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `₺${Math.round(n / 1_000)}K`;
  return `₺${Math.round(n)}`;
}

export default function Channels() {
  const { filters, setFilter } = useFilters();
  const [channels, setChannels] = useState([]);
  const [prevChannels, setPrevChannels] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hiddenWidgets, setHiddenWidgets] = useState(() => {
    try { const s = localStorage.getItem('channels_hidden_widgets'); return s ? new Set(JSON.parse(s)) : new Set(); } catch { return new Set(); }
  });
  const [showWidgetPanel, setShowWidgetPanel] = useState(false);

  const toggleWidget = (key) => {
    setHiddenWidgets(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      localStorage.setItem('channels_hidden_widgets', JSON.stringify([...next]));
      return next;
    });
  };
  const resetWidgets = () => { setHiddenWidgets(new Set()); localStorage.removeItem('channels_hidden_widgets'); };

  const pageParams = useMemo(() => {
    const p = {};
    if (filters.dateFrom)   p.date_from   = filters.dateFrom;
    if (filters.dateTo)     p.date_to     = filters.dateTo;
    if (filters.revenueMin) p.revenue_min = filters.revenueMin;
    if (filters.revenueMax) p.revenue_max = filters.revenueMax;
    if (filters.roasMin)    p.roas_min    = filters.roasMin;
    if (filters.roasMax)    p.roas_max    = filters.roasMax;
    if (filters.ordersMin)  p.orders_min  = filters.ordersMin;
    if (filters.ordersMax)  p.orders_max  = filters.ordersMax;
    return p;
  }, [filters.dateFrom, filters.dateTo, filters.revenueMin, filters.revenueMax, filters.roasMin, filters.roasMax, filters.ordersMin, filters.ordersMax]);

  const prevPageParams = useMemo(() => {
    const { dateFrom, dateTo, revenueMin, revenueMax, roasMin, roasMax, ordersMin, ordersMax } = filters;
    if (!dateFrom || !dateTo) return null;
    const from = new Date(dateFrom);
    const to   = new Date(dateTo);
    const days = Math.round((to - from) / (1000 * 60 * 60 * 24));
    const prevTo   = new Date(from);
    prevTo.setDate(prevTo.getDate() - 1);
    const prevFrom = new Date(prevTo);
    prevFrom.setDate(prevFrom.getDate() - days);
    const p = {
      date_from: prevFrom.toISOString().split('T')[0],
      date_to:   prevTo.toISOString().split('T')[0],
    };
    if (revenueMin) p.revenue_min = revenueMin;
    if (revenueMax) p.revenue_max = revenueMax;
    if (roasMin)    p.roas_min    = roasMin;
    if (roasMax)    p.roas_max    = roasMax;
    if (ordersMin)  p.orders_min  = ordersMin;
    if (ordersMax)  p.orders_max  = ordersMax;
    return p;
  }, [filters.dateFrom, filters.dateTo, filters.revenueMin, filters.revenueMax, filters.roasMin, filters.roasMax, filters.ordersMin, filters.ordersMax]);

  const selectedChannel = filters.channel;

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const [res, pRes] = await Promise.allSettled([
        getChannelPerformance(pageParams),
        prevPageParams ? getChannelPerformance(prevPageParams) : Promise.resolve(null),
      ]);
      setChannels(res.status === 'fulfilled' ? res.value.data.data.rows ?? [] : []);
      setPrevChannels(pRes?.status === 'fulfilled' && pRes.value ? pRes.value.data.data.rows ?? [] : []);
    } catch (_) {}
    setLoading(false);
  }, [pageParams, prevPageParams]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleChannelClick = (name) => setFilter('channel', name === selectedChannel ? '' : name);
  const handleRowClick = (row) => handleChannelClick(row.channel_group);

  /* ── Türetilmiş veriler ── */
  const paidChannels    = useMemo(() => channels.filter(c => Number(c.spend) > 0), [channels]);
  const organicChannels = useMemo(() => channels.filter(c => !(Number(c.spend) > 0)), [channels]);

  const totalPaidSpend = useMemo(() => paidChannels.reduce((s, c) => s + (Number(c.spend) || 0), 0), [paidChannels]);
  const totalPaidRoas  = useMemo(() => {
    const rev = paidChannels.reduce((s, c) => s + (Number(c.revenue) || 0), 0);
    return totalPaidSpend > 0 ? rev / totalPaidSpend : null;
  }, [paidChannels, totalPaidSpend]);
  const organicRevenue = useMemo(() => organicChannels.reduce((s, c) => s + (Number(c.revenue) || 0), 0), [organicChannels]);
  const bestCvrChannel = useMemo(() => [...channels].sort((a, b) => Number(b.conversion_rate) - Number(a.conversion_rate))[0], [channels]);

  const totalRevenue = useMemo(() => channels.reduce((s, c) => s + (Number(c.revenue) || 0), 0), [channels]);

  const chartColors = useMemo(() => channels.map(r => {
    if (selectedChannel && r.channel_group !== selectedChannel) return getChannelColor(r.channel_group) + '55';
    return getChannelColor(r.channel_group);
  }), [channels, selectedChannel]);

  const sortedChannels = useMemo(() => {
    if (!selectedChannel) return channels;
    return [
      ...channels.filter(r => r.channel_group === selectedChannel),
      ...channels.filter(r => r.channel_group !== selectedChannel),
    ];
  }, [channels, selectedChannel]);

  /* ── Scatter: ücretli kanallar ── */
  const scatterPaid = useMemo(() => paidChannels.map(c => ({
    x: Number(c.spend),
    y: Number(c.roas) || 0,
    r: Number(c.revenue),
    label: c.channel_group,
    meta: { 'Ciro': formatCurrency(Number(c.revenue)), 'Harcama': formatCurrency(Number(c.spend)) },
  })), [paidChannels]);

  /* ── Bar: organik kanallar — Oturum / CVR / Gelir ── */
  const organicLabels  = organicChannels.map(c => c.channel_group);
  const organicSessions= organicChannels.map(c => Number(c.sessions) || 0);
  const organicCvr     = organicChannels.map(c => Number(c.conversion_rate) * 100 || 0);
  const organicRev     = organicChannels.map(c => Number(c.revenue) || 0);

  const tableColumns = [
    {
      key: 'channel_group', label: 'Kanal',
      render: (v) => (
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          {v === selectedChannel && (
            <span style={{ display: 'inline-block', width: 6, height: 6, borderRadius: '50%', background: 'var(--color-brand)', flexShrink: 0 }} />
          )}
          {v}
        </span>
      ),
    },
    { key: 'sessions',        label: 'Oturum',         align: 'right', render: v => formatNumber(Number(v)) },
    { key: 'orders',          label: 'Sipariş',         align: 'right', render: v => formatNumber(Number(v)) },
    { key: 'revenue',         label: 'Ciro',            align: 'right', render: v => formatCurrency(Number(v)) },
    { key: 'spend',           label: 'Harcama',         align: 'right', render: v => Number(v) > 0 ? formatCurrency(Number(v)) : <span style={{ color: 'var(--color-text-muted)' }}>—</span> },
    {
      key: 'roas', label: <abbr title="Reklam Harcaması Getirisi (Gelir ÷ Harcama)" style={{ textDecoration: 'none', borderBottom: '1px dotted currentColor', cursor: 'default', userSelect: 'none' }}>ROAS</abbr>, align: 'right',
      render: v => {
        const n = Number(v);
        if (!n || isNaN(n)) return (
          <span style={{ display: 'inline-block', padding: '1px 7px', borderRadius: 4, fontSize: 11, fontWeight: 600,
            background: 'var(--color-border-light)', color: 'var(--color-text-muted)' }}>Organik</span>
        );
        const color = n >= 5 ? 'var(--color-success)' : n >= 2 ? 'var(--color-warning)' : 'var(--color-danger)';
        const bg    = n >= 5 ? 'var(--color-success-bg)' : n >= 2 ? 'var(--color-warning-bg)' : 'var(--color-danger-bg)';
        return <span style={{ padding: '1px 7px', borderRadius: 4, fontSize: 11, fontWeight: 700, background: bg, color }}>{formatRoas(n)}</span>;
      },
    },
    { key: 'conversion_rate', label: <abbr title="CVR — Dönüşüm Oranı: Sipariş ÷ Oturum" style={{ textDecoration: 'none', borderBottom: '1px dotted currentColor', cursor: 'default', userSelect: 'none' }}>Dönüşüm Oranı</abbr>, align: 'right', render: v => formatPercent(Number(v)) },
  ];

  const handleExport = () => {
    const prevPaidChannels = prevChannels.filter(c => Number(c.spend) > 0);
    const prevTotalPaidSpend = prevPaidChannels.reduce((s, c) => s + (Number(c.spend) || 0), 0);
    const prevPaidRev = prevPaidChannels.reduce((s, c) => s + (Number(c.revenue) || 0), 0);
    const prevTotalPaidRoas = prevTotalPaidSpend > 0 ? prevPaidRev / prevTotalPaidSpend : null;
    const prevOrganicRevenue = prevChannels.filter(c => !(Number(c.spend) > 0))
      .reduce((s, c) => s + (Number(c.revenue) || 0), 0);

    const kpiRows = [
      { label: 'Toplam Ücretli Harcama', value: totalPaidSpend > 0 ? Number(totalPaidSpend) : null, prevValue: prevTotalPaidSpend > 0 ? Number(prevTotalPaidSpend) : null, format: 'currency' },
      { label: 'Toplam Ücretli ROAS',    value: totalPaidRoas != null ? Number(totalPaidRoas) : null, prevValue: prevTotalPaidRoas != null ? Number(prevTotalPaidRoas) : null, format: 'decimal' },
      { label: 'Organik Toplam Gelir',   value: organicRevenue > 0 ? Number(organicRevenue) : null, prevValue: prevOrganicRevenue > 0 ? Number(prevOrganicRevenue) : null, format: 'currency' },
      { label: bestCvrChannel ? `En Yüksek CVR — ${bestCvrChannel.channel_group}` : 'En Yüksek CVR\'li Kanal', value: bestCvrChannel ? Number(bestCvrChannel.conversion_rate) : null, format: 'percent' },
    ];
    exportFullReport(
      [{ data: channels, columns: EXCEL_COLS, sheetName: 'Kanal Listesi' }],
      'kanallar',
      {
        filters:    filters,
        reportName: 'Kanallar Raporu',
        kpiRows,
      }
    );
  };

  const channelActions = (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <button
        onClick={() => setShowWidgetPanel(p => !p)}
        className={`btn btn-secondary btn-sm${showWidgetPanel ? ' active' : ''}`}
        style={{ gap: 5, position: 'relative' }}
        title="Görünümü Özelleştir"
      >
        <EyeIcon /> Görünümü Özelleştir
        {hiddenWidgets.size > 0 && (
          <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 16, height: 16, borderRadius: '50%', background: 'var(--color-brand)', color: '#fff', fontSize: 9, fontWeight: 700, marginLeft: 2 }}>{hiddenWidgets.size}</span>
        )}
      </button>
      <button onClick={handleExport} disabled={channels.length === 0}
        className="btn btn-secondary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
        </svg>
        Excel İndir
      </button>
    </div>
  );

  return (
    <PageWrapper title="Kanallar" subtitle="Kanal bazlı gelir, dönüşüm ve ROAS karşılaştırması" actions={channelActions}>
      <div style={{ marginBottom: 28 }}><FilterPanel show={['date', 'advanced']} /></div>

      {showWidgetPanel && (
        <div style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 10, padding: '12px 16px', marginBottom: 16, display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
          <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '.05em', marginRight: 4, whiteSpace: 'nowrap' }}>Widgetlar</span>
          {WIDGET_DEFS.map(w => {
            const isHidden = hiddenWidgets.has(w.key);
            return (
              <button key={w.key} onClick={() => toggleWidget(w.key)} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '4px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600, border: `1px solid ${isHidden ? 'var(--color-border)' : 'var(--color-success)'}`, background: isHidden ? 'var(--color-bg-page)' : 'var(--color-success-bg)', color: isHidden ? 'var(--color-text-muted)' : 'var(--color-success)', cursor: 'pointer', transition: 'all .15s' }}>
                {isHidden ? '○' : '●'} {w.label}
              </button>
            );
          })}
          {hiddenWidgets.size > 0 && (
            <button onClick={resetWidgets} style={{ marginLeft: 'auto', padding: '4px 12px', borderRadius: 6, fontSize: 11, fontWeight: 600, border: '1px solid var(--color-border)', background: 'transparent', color: 'var(--color-text-muted)', cursor: 'pointer' }}>Tümünü Göster</button>
          )}
        </div>
      )}

      {/* ── 4 KPI Kartı ── */}
      {!hiddenWidgets.has('kpi_cards') && <div className="grid-4col" style={{ marginBottom: 24 }}>
        {[
          {
            label: 'Toplam Ücretli Harcama',
            value: formatCurrencyCompact(totalPaidSpend),
            sub: `${paidChannels.length} ücretli kanal`,
            color: '#F79009',
          },
          {
            label: 'Toplam Ücretli ROAS',
            value: totalPaidRoas != null ? formatRoas(totalPaidRoas) : '—',
            sub: `${paidChannels.length} ücretli kanal`,
            color: '#7A5AF8',
          },
          {
            label: 'Organik Toplam Gelir',
            value: formatCurrencyCompact(organicRevenue),
            sub: `${organicChannels.length} organik kanal`,
            color: '#12B76A',
          },
          {
            label: 'En Yüksek CVR',
            value: bestCvrChannel ? formatPercent(Number(bestCvrChannel.conversion_rate)) : '—',
            sub: bestCvrChannel?.channel_group ?? '',
            color: '#2E90FA',
          },
        ].map(({ label, value, sub, color }) => (
          <div key={label} style={{
            background: 'var(--color-bg-card)',
            border: '1px solid var(--color-border)',
            borderTop: `3px solid ${color}`,
            borderRadius: 10,
            padding: '14px 18px',
          }}>
            {loading ? (
              <>
                <div className="skeleton" style={{ width: '55%', height: 9, marginBottom: 8 }} />
                <div className="skeleton" style={{ width: '70%', height: 20 }} />
                <div className="skeleton" style={{ width: '50%', height: 9, marginTop: 6 }} />
              </>
            ) : (
              <>
                <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--color-text-muted)', marginBottom: 4 }}>{label}</p>
                <p style={{ fontSize: 22, fontWeight: 700, color: 'var(--color-text-primary)', fontVariantNumeric: 'tabular-nums', lineHeight: 1.2 }}>{value}</p>
                <p style={{ fontSize: 11, color: 'var(--color-text-secondary)', marginTop: 4 }}>{sub}</p>
              </>
            )}
          </div>
        ))}
      </div>}

      {selectedChannel && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '8px 14px', marginBottom: 16,
          background: 'rgba(238,52,35,0.07)', border: '1px solid rgba(238,52,35,0.2)', borderRadius: 8,
          fontSize: 13, color: 'var(--color-text-secondary)' }}>
          <span style={{ width: 8, height: 8, borderRadius: '50%', background: 'var(--color-brand)', display: 'inline-block' }} />
          <strong style={{ color: 'var(--color-text-primary)' }}>{selectedChannel}</strong> vurgulanıyor
          <button onClick={() => setFilter('channel', '')} style={{ marginLeft: 'auto', background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, color: 'var(--color-text-muted)' }}>Temizle ×</button>
        </div>
      )}

      {/* ── Donut + Scatter ── */}
      {!hiddenWidgets.has('charts_row') && <div className="grid-2col" style={{ marginBottom: 24 }}>
        <DonutChart
          title="Kanal Gelir Dağılımı"
          subtitle="Gelire göre · dilime tıklayarak filtrele"
          labels={channels.map(r => r.channel_group)}
          values={channels.map(r => Number(r.revenue) || 0)}
          colors={chartColors}
          height={280}
          loading={loading}
          onSliceClick={handleChannelClick}
          centerText={totalRevenue > 0 ? (totalRevenue >= 1_000_000 ? `₺${(totalRevenue / 1_000_000).toFixed(1)}M` : `₺${Math.round(totalRevenue / 1_000)}K`) : null}
        />
        <ScatterChart
          title="Ücretli Kanallar — Harcama vs ROAS"
          subtitle="Baloncuk büyüklüğü: Ciro · Yeşil çizgi: 5x hedef ROAS"
          datasets={scatterPaid.length ? [{ label: 'Kanal', points: scatterPaid, color: '#2E90FA' }] : []}
          xLabel="Harcama (₺)"
          yLabel="ROAS"
          height={280}
          loading={loading}
          referenceY={5}
          referenceLabel="Hedef 5x"
          xFormatter={fmtK}
          yFormatter={v => `${v.toFixed(1)}x`}
        />
      </div>}

      {/* ── Organik Kanallar Bar ── */}
      {!hiddenWidgets.has('organic_chart') && organicChannels.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          <BarChart
            title="Organik Kanallar — Trafik Kalitesi"
            subtitle="Oturum / Dönüşüm Oranı (%) / Gelir (₺) · kanal bazlı karşılaştırma"
            labels={organicLabels}
            datasets={[
              { label: 'Oturum',          data: organicSessions, color: '#2E90FA' },
              { label: 'CVR (%×1000)',     data: organicCvr.map(v => v * 1000), color: '#12B76A' },
              { label: 'Gelir (₺/1000)',   data: organicRev.map(v => v / 1000), color: '#7A5AF8' },
            ]}
            height={260}
            loading={loading}
          />
        </div>
      )}

      {/* ── Tablo ── */}
      {!hiddenWidgets.has('channel_table') && <DataTable
        columns={tableColumns}
        rows={sortedChannels}
        loading={loading}
        emptyText="Kanal verisi bulunamadı"
        onRowClick={handleRowClick}
        activeRowKey="channel_group"
        activeRowValue={selectedChannel}
      />}
    </PageWrapper>
  );
}
