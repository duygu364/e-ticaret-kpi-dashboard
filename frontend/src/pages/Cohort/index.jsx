import { useEffect, useState, useCallback } from 'react';
import PageWrapper from '../../components/layout/PageWrapper';
import FilterPanel from '../../components/filters/FilterPanel';
import KpiCard from '../../components/kpi/KpiCard';
import LineChart from '../../components/charts/LineChart';
import BarChart from '../../components/charts/BarChart';
import HeatmapChart from '../../components/charts/HeatmapChart';
import DataTable from '../../components/tables/DataTable';
import { useFilters } from '../../hooks/useFilters';
import { exportData } from '../../services/api';
import { formatNumber, formatPercent, formatCurrency, formatCurrencyCompact } from '../../utils/format';
import { exportFullReport } from '../../utils/exportExcel';

const EXCEL_COLS = [
  { key: 'cohort_month',     label: 'Kohort Ayı' },
  { key: 'total_customers',  label: 'Toplam Müşteri',  format: 'integer' },
  { key: 'offset_month',     label: 'Ay Farkı',        format: 'integer' },
  { key: 'active_customers', label: 'Aktif Müşteri',   format: 'integer' },
  { key: 'retention_rate',   label: 'Retention Oranı', format: 'percent' },
  { key: 'revenue',          label: 'Gelir (₺)',        format: 'currency' },
];

const SUMMARY_EXCEL_COLS = [
  { key: 'cohort_month',         label: 'Kohort Ayı' },
  { key: 'total_customers',      label: 'Toplam Müşteri',       format: 'integer' },
  { key: 'retention_1',          label: '+1 Ay Retention',      format: 'percent' },
  { key: 'total_revenue',        label: 'Toplam Gelir (₺)',     format: 'currency' },
  { key: 'revenue_per_customer', label: 'Müş. Başı Gelir (₺)', format: 'currency' },
];

function getPrevPeriodParams(dateFrom, dateTo) {
  if (!dateFrom || !dateTo) return null;
  const d1 = new Date(dateFrom);
  const d2 = new Date(dateTo);
  const diffDays = Math.ceil(Math.abs(d2 - d1) / (1000 * 60 * 60 * 24));
  const prevTo = new Date(d1);
  prevTo.setDate(prevTo.getDate() - 1);
  const prevFrom = new Date(prevTo);
  prevFrom.setDate(prevFrom.getDate() - diffDays);
  return {
    date_from: prevFrom.toISOString().split('T')[0],
    date_to: prevTo.toISOString().split('T')[0],
  };
}

function getPrevLabel(dateFrom, dateTo) {
  if (!dateFrom || !dateTo) return 'Önceki Dönem';
  const days = Math.round((new Date(dateTo) - new Date(dateFrom)) / (1000 * 60 * 60 * 24));
  if (days <= 7)   return 'Önceki Hafta';
  if (days <= 35)  return 'Önceki Ay';
  if (days <= 100) return 'Önceki Çeyrek';
  if (days <= 200) return 'Önceki 6 Ay';
  return 'Önceki Yıl';
}

function computeKpis(rows) {
  const offset1 = rows.filter(r => Number(r.offset_month) === 1);
  const avgRetention1 = offset1.length > 0
    ? offset1.reduce((s, r) => s + Number(r.retention_rate), 0) / offset1.length
    : 0;
  const repeatRevenue = rows
    .filter(r => Number(r.offset_month) > 0)
    .reduce((s, r) => s + Number(r.revenue), 0);
  const best = offset1.length > 0
    ? offset1.reduce((max, r) => Number(r.retention_rate) > Number(max.retention_rate) ? r : max)
    : null;
  const qualified = offset1.filter(r => Number(r.total_customers) >= 5);
  const worst = qualified.length > 0
    ? qualified.reduce((min, r) => Number(r.retention_rate) < Number(min.retention_rate) ? r : min)
    : null;
  return {
    avgRetention1,
    repeatRevenue,
    bestCohort: best?.cohort_month ?? '—',
    bestRetention1: best ? Number(best.retention_rate) : 0,
    worstCohort: worst?.cohort_month ?? '—',
    worstRetention1: worst ? Number(worst.retention_rate) : 0,
  };
}

function buildRetentionCurve(rows) {
  const byOffset = {};
  for (const r of rows) {
    const offset = Number(r.offset_month);
    if (!byOffset[offset]) byOffset[offset] = { sum: 0, count: 0 };
    byOffset[offset].sum += Number(r.retention_rate);
    byOffset[offset].count += 1;
  }
  const keys = Object.keys(byOffset).map(Number);
  if (keys.length === 0) return { labels: [], data: [] };
  const maxOffset = Math.max(...keys);
  const labels = [];
  const data = [];
  for (let i = 0; i <= maxOffset; i++) {
    labels.push(`${i}. Ay`);
    data.push(byOffset[i] ? byOffset[i].sum / byOffset[i].count : null);
  }
  return { labels, data };
}

function buildSummaryTable(rows) {
  const byC = {};
  for (const r of rows) {
    const c = r.cohort_month;
    if (!byC[c]) {
      byC[c] = {
        cohort_month: c,
        total_customers: Number(r.total_customers),
        retention_1: null,
        total_revenue: 0,
        revenue_per_customer: 0,
      };
    }
    byC[c].total_revenue += Number(r.revenue);
    if (Number(r.offset_month) === 1) byC[c].retention_1 = Number(r.retention_rate);
  }
  return Object.values(byC)
    .map(c => ({
      ...c,
      revenue_per_customer: c.total_customers > 0 ? c.total_revenue / c.total_customers : 0,
    }))
    .sort((a, b) => a.cohort_month.localeCompare(b.cohort_month));
}

const TABLE_COLS = [
  { key: 'cohort_month',        label: 'Kohort Ayı' },
  { key: 'total_customers',     label: 'Toplam Müşteri',  align: 'right', render: v => formatNumber(v) },
  { key: 'retention_1',         label: '+1 Ay Retention', align: 'right', render: v => v !== null ? formatPercent(v) : '—' },
  { key: 'total_revenue',       label: 'Toplam Gelir',    align: 'right', render: v => formatCurrency(v) },
  { key: 'revenue_per_customer', label: 'Müş. Başı Gelir', align: 'right', render: v => formatCurrency(v) },
];

const WIDGET_DEFS = [
  { key: 'kpi_cards',      label: 'KPI Kartları' },
  { key: 'retention_chart', label: 'Retention Eğrisi' },
  { key: 'insight_strip',  label: 'Insight Şeridi' },
  { key: 'heatmap',        label: 'Retention Heatmap' },
  { key: 'cohort_bar',     label: 'Müşteri Edinimi' },
  { key: 'cohort_table',   label: 'Kohort Tablosu' },
];

const EyeIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
);

export default function Cohort() {
  const { apiParams } = useFilters();
  const [points, setPoints] = useState([]);
  const [prevPoints, setPrevPoints] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hiddenWidgets, setHiddenWidgets] = useState(() => {
    try { const s = localStorage.getItem('cohort_hidden_widgets'); return s ? new Set(JSON.parse(s)) : new Set(); } catch { return new Set(); }
  });
  const [showWidgetPanel, setShowWidgetPanel] = useState(false);
  const toggleWidget = (key) => {
    setHiddenWidgets(prev => {
      const next = new Set(prev); if (next.has(key)) next.delete(key); else next.add(key);
      localStorage.setItem('cohort_hidden_widgets', JSON.stringify([...next])); return next;
    });
  };
  const resetWidgets = () => { setHiddenWidgets(new Set()); localStorage.removeItem('cohort_hidden_widgets'); };

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const prevParams = getPrevPeriodParams(apiParams.date_from, apiParams.date_to);
      const [res, pRes] = await Promise.allSettled([
        exportData('agg_cohort_retention', apiParams),
        prevParams ? exportData('agg_cohort_retention', prevParams) : Promise.resolve(null),
      ]);
      if (res.status === 'fulfilled' && res.value) {
        setPoints((res.value.data.data.rows ?? []).filter(r => Number(r.total_customers) > 0));
      } else {
        setPoints([]);
      }
      if (pRes.status === 'fulfilled' && pRes.value) {
        setPrevPoints((pRes.value.data.data.rows ?? []).filter(r => Number(r.total_customers) > 0));
      } else {
        setPrevPoints([]);
      }
    } catch (_) {}
    setLoading(false);
  }, [apiParams]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const currKpi = computeKpis(points);
  const prevKpi = computeKpis(prevPoints);
  const getTrend = (curr, prev) => (prev === 0 ? null : (curr - prev) / prev);

  const curve = buildRetentionCurve(points);
  const prevCurve = buildRetentionCurve(prevPoints);
  const maxLen = Math.max(curve.labels.length, prevCurve.labels.length);
  const allLabels = Array.from({ length: maxLen }, (_, i) => `${i}. Ay`);
  const padData = (data) => {
    const padded = [...data];
    while (padded.length < maxLen) padded.push(null);
    return padded;
  };

  // Insight hesaplamaları
  const retTrend = currKpi.avgRetention1 > 0 && prevKpi.avgRetention1 > 0
    ? getTrend(currKpi.avgRetention1, prevKpi.avgRetention1)
    : null;

  let maxDrop = 0;
  let maxDropLabel = '';
  for (let i = 1; i < curve.data.length; i++) {
    if (curve.data[i] !== null && curve.data[i - 1] !== null && curve.data[i - 1] > 0) {
      const drop = curve.data[i - 1] - curve.data[i];
      if (drop > maxDrop) { maxDrop = drop; maxDropLabel = `${i - 1}. Ay → ${i}. Ay`; }
    }
  }

  const revenueByC = {};
  for (const r of points) {
    const c = r.cohort_month;
    revenueByC[c] = (revenueByC[c] || 0) + Number(r.revenue);
  }
  const bestRevEntry = Object.entries(revenueByC).sort(([, a], [, b]) => b - a)[0];
  const bestRevCohort = bestRevEntry?.[0] ?? '—';
  const bestRevAmount = bestRevEntry?.[1] ?? 0;

  const summaryTable = buildSummaryTable(points);
  const heatmapPoints = points.map(r => ({
    cohort_month:    r.cohort_month,
    offset_month:    Number(r.offset_month),
    retention_rate:  Number(r.retention_rate),
    active_customers: Number(r.active_customers),
    revenue:         Number(r.revenue),
  }));
  const cohortSummary = points.filter(r => Number(r.offset_month) === 0);
  const dynamicPrevLabel = getPrevLabel(apiParams.date_from, apiParams.date_to);

  const handleExport = () => {
    const kpiRows = [
      { label: 'Ort. Retention (Ay+1)', value: currKpi.avgRetention1 > 0 ? Number(currKpi.avgRetention1) : null, prevValue: prevKpi.avgRetention1 > 0 ? Number(prevKpi.avgRetention1) : null, format: 'percent' },
      { label: 'Tekrar Alım Geliri',    value: currKpi.repeatRevenue > 0 ? Number(currKpi.repeatRevenue) : null, prevValue: prevKpi.repeatRevenue > 0 ? Number(prevKpi.repeatRevenue) : null, format: 'currency' },
      { label: 'En Sadık Kohort',       value: currKpi.bestCohort || '—' },
      { label: 'En Hızlı Kaybedilen',  value: currKpi.worstCohort || '—' },
    ];
    exportFullReport(
      [
        { data: summaryTable, columns: SUMMARY_EXCEL_COLS, sheetName: 'Kohort Özeti' },
        { data: points,       columns: EXCEL_COLS,         sheetName: 'Ham Veri' },
      ],
      'musteri_sadakati',
      {
        filters: apiParams,
        reportName: 'Müşteri Sadakati Raporu',
        kpiRows,
      }
    );
  };

  const cohortActions = (
    <div style={{ display: 'flex', gap: 8 }}>
      <button
        className="btn btn-secondary btn-sm"
        style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        onClick={() => setShowWidgetPanel(p => !p)}
      >
        <EyeIcon /> Görünümü Özelleştir
      </button>
      <button
        onClick={handleExport}
        disabled={points.length === 0}
        className="btn btn-secondary btn-sm"
        style={{ display: 'flex', alignItems: 'center', gap: 6 }}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
          <polyline points="7 10 12 15 17 10"/>
          <line x1="12" y1="15" x2="12" y2="3"/>
        </svg>
        Excel İndir
      </button>
    </div>
  );

  return (
    <PageWrapper title="Müşteri Sadakati" subtitle="Kohort bazlı retention ve gelir analizi" actions={cohortActions}>
      <div style={{ marginBottom: 28 }}><FilterPanel show={['date']} /></div>

      {showWidgetPanel && (
        <div style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 10, padding: '14px 18px', marginBottom: 20, display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
          <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-secondary)', marginRight: 4 }}>Bölümler:</span>
          {WIDGET_DEFS.map(w => (
            <button key={w.key} onClick={() => toggleWidget(w.key)}
              style={{ display: 'flex', alignItems: 'center', gap: 6, padding: '5px 12px', borderRadius: 6, border: '1px solid var(--color-border)', background: hiddenWidgets.has(w.key) ? 'var(--color-bg-page)' : 'var(--color-success-bg)', color: hiddenWidgets.has(w.key) ? 'var(--color-text-muted)' : 'var(--color-success)', fontSize: 12, fontWeight: 500, cursor: 'pointer' }}>
              <EyeIcon /> {w.label}
            </button>
          ))}
          {hiddenWidgets.size > 0 && (
            <button onClick={resetWidgets} style={{ marginLeft: 'auto', fontSize: 12, color: 'var(--color-text-muted)', background: 'none', border: 'none', cursor: 'pointer', textDecoration: 'underline' }}>Tümünü Göster</button>
          )}
        </div>
      )}

      {!hiddenWidgets.has('kpi_cards') && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 16, marginBottom: 24 }}>
          <KpiCard
            label="Ort. Retention (Ay+1)"
            value={formatPercent(currKpi.avgRetention1)}
            trend={getTrend(currKpi.avgRetention1, prevKpi.avgRetention1)}
            prevValue={formatPercent(prevKpi.avgRetention1)}
            prevLabel={dynamicPrevLabel}
            color={currKpi.avgRetention1 >= 0.3 ? '#12B76A' : currKpi.avgRetention1 >= 0.15 ? '#F79009' : '#F04438'}
            loading={loading}
          />
          <KpiCard
            label="Tekrar Alım Geliri"
            value={formatCurrencyCompact(currKpi.repeatRevenue)}
            trend={getTrend(currKpi.repeatRevenue, prevKpi.repeatRevenue)}
            prevValue={formatCurrencyCompact(prevKpi.repeatRevenue)}
            prevLabel={dynamicPrevLabel}
            loading={loading}
          />
          <KpiCard
            label="En Sadık Kohort"
            value={currKpi.bestCohort}
            subtitle={currKpi.bestCohort !== '—' ? `Ay+1 retention: ${formatPercent(currKpi.bestRetention1)}` : undefined}
            color="#12B76A"
            loading={loading}
            isText
          />
          <KpiCard
            label="En Hızlı Kaybedilen"
            value={currKpi.worstCohort}
            subtitle={currKpi.worstCohort !== '—' ? `Ay+1 retention: ${formatPercent(currKpi.worstRetention1)}` : undefined}
            color="#F04438"
            loading={loading}
            isText
          />
        </div>
      )}

      {!hiddenWidgets.has('retention_chart') && (
        <div style={{ marginBottom: 24 }}>
          <LineChart
            title="Retention Eğrisi — Kohort Ortalaması"
            subtitle="Her offset ayı için tüm kohortların ortalama retention oranı"
            labels={allLabels}
            datasets={[
              {
                label: 'Mevcut Dönem',
                data: padData(curve.data).map(v => v !== null ? +(v * 100).toFixed(2) : null),
                color: '#2E90FA',
                fill: true,
              },
              ...(prevPoints.length > 0 ? [{
                label: dynamicPrevLabel,
                data: padData(prevCurve.data).map(v => v !== null ? +(v * 100).toFixed(2) : null),
                color: '#98A2B3',
                borderDash: [5, 4],
              }] : []),
            ]}
            yTickFormatter={v => `%${v.toFixed(0)}`}
            height={260}
            loading={loading}
          />
        </div>
      )}

      {!hiddenWidgets.has('insight_strip') && !loading && points.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 12, marginBottom: 24 }}>
          <div style={{
            background: 'var(--color-bg-card)',
            border: '1px solid var(--color-border)',
            borderLeft: `3px solid ${retTrend === null ? 'var(--color-brand)' : retTrend >= 0 ? '#12B76A' : '#F04438'}`,
            borderRadius: 'var(--r-lg)',
            padding: '14px 16px',
          }}>
            <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--color-text-muted)', marginBottom: 8 }}>Sadakat Trendi</p>
            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text-primary)', lineHeight: 1.5 }}>
              {currKpi.avgRetention1 > 0
                ? `Ay+1 retention ortalaması ${formatPercent(currKpi.avgRetention1)}${retTrend !== null ? ` (${retTrend >= 0 ? '+' : ''}${(retTrend * 100).toFixed(1)}% önceki döneme göre)` : ''}`
                : 'Ay+1 retention verisi bulunamadı'}
            </p>
          </div>
          <div style={{
            background: 'var(--color-bg-card)',
            border: '1px solid var(--color-border)',
            borderLeft: '3px solid #F79009',
            borderRadius: 'var(--r-lg)',
            padding: '14px 16px',
          }}>
            <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--color-text-muted)', marginBottom: 8 }}>Kritik Düşüş Noktası</p>
            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text-primary)', lineHeight: 1.5 }}>
              {maxDropLabel
                ? `En büyük ortalama kayıp ${maxDropLabel} arasında: -%${(maxDrop * 100).toFixed(1)} puanlık düşüş`
                : 'Yeterli veri bulunamadı'}
            </p>
          </div>
          <div style={{
            background: 'var(--color-bg-card)',
            border: '1px solid var(--color-border)',
            borderLeft: '3px solid #7A5AF8',
            borderRadius: 'var(--r-lg)',
            padding: '14px 16px',
          }}>
            <p style={{ fontSize: 10, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', color: 'var(--color-text-muted)', marginBottom: 8 }}>En Değerli Kohort</p>
            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text-primary)', lineHeight: 1.5 }}>
              {bestRevCohort !== '—'
                ? `${bestRevCohort} kohortu ${formatCurrency(bestRevAmount)} toplam geliriyle öne çıkıyor`
                : 'Veri bulunamadı'}
            </p>
          </div>
        </div>
      )}

      {!hiddenWidgets.has('heatmap') && (
        <div style={{ marginBottom: 24 }}>
          <HeatmapChart
            title="Retention Heatmap — Kohort × Ay"
            points={heatmapPoints}
            height={Math.max(200, cohortSummary.length * 44 + 60)}
            loading={loading}
          />
        </div>
      )}

      {!hiddenWidgets.has('cohort_bar') && (
        <div style={{ marginBottom: 24 }}>
          <BarChart
            title="Kohort Başına Yeni Müşteri Edinimi"
            subtitle="Her kohort ayında ilk kez alışveriş yapan müşteri sayısı"
            labels={cohortSummary.map(r => r.cohort_month)}
            datasets={[{
              label: 'Yeni Müşteri',
              data: cohortSummary.map(r => Number(r.total_customers)),
              color: '#2E90FA',
            }]}
            height={220}
            loading={loading}
          />
        </div>
      )}

      {!hiddenWidgets.has('cohort_table') && (
        <div className="table-scroll">
          <DataTable
            columns={TABLE_COLS}
            rows={summaryTable}
            loading={loading}
            pageSize={20}
            defaultSortKey="total_revenue"
            defaultSortDir="desc"
            emptyText="Kohort verisi bulunamadı"
          />
        </div>
      )}
    </PageWrapper>
  );
}
