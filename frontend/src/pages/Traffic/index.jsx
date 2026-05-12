import { useEffect, useState, useCallback } from 'react';
import PageWrapper from '../../components/layout/PageWrapper';
import FilterPanel from '../../components/filters/FilterPanel';
import KpiCard from '../../components/kpi/KpiCard';
import KpiGrid from '../../components/kpi/KpiGrid';
import LineChart from '../../components/charts/LineChart';
import BarChart from '../../components/charts/BarChart';
import DataTable from '../../components/tables/DataTable';
import { useFilters } from '../../hooks/useFilters';
import { getKpiSummary, getDashboardTrend, getChannelPerformance } from '../../services/api';
import {
  formatNumber, formatPercent, formatDuration, formatDate, formatCurrency,
} from '../../utils/format';
import { exportFullReport } from '../../utils/exportExcel';
import { getChannelColor } from '../../utils/channelColors';

// ── Eşik sabitleri ──────────────────────────────────────────────────────────
const BOUNCE_WARN_THRESHOLD    = 0.60;   // %60 üstü → yüksek çıkış uyarısı
const CVR_WARN_THRESHOLD       = 0.005;  // %0.5 altı → düşük dönüşüm uyarısı
const PAGES_WARN_THRESHOLD     = 2;      // 2 altı → düşük gezinti uyarısı

// ── Excel kolonları ──────────────────────────────────────────────────────────
const EXCEL_COLS = [
  { key: 'channel_group',   label: 'Kanal' },
  { key: 'sessions',        label: 'Oturum',          format: 'integer' },
  { key: 'users',           label: 'Kullanıcı',        format: 'integer' },
  { key: 'avg_order_value', label: 'Ort. Sepet (₺)',   format: 'currency' },
  { key: 'conversion_rate', label: 'CVR',              format: 'percent' },
  { key: 'avg_bounce_rate', label: 'Hemen Çıkma',      format: 'percent' },
];

const WIDGET_DEFS = [
  { key: 'kpi_cards',    label: 'KPI Kartları' },
  { key: 'trend_chart',  label: 'Trafik Trendi' },
  { key: 'channel_bar',  label: 'Kanal Bazlı Analiz' },
  { key: 'traffic_table',label: 'Kaynak Listesi' },
];

const EyeIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
);

// ── Yardımcı: KPI kartı uyarı rengi ─────────────────────────────────────────
// invert=true → metrik kötüyse yüksek (bounce), invert=false → kötüyse düşük (cvr/pages)
function getThresholdColor(value, threshold, invert = true) {
  if (value == null || isNaN(value)) return 'var(--color-brand)';
  const bad = invert ? value > threshold : value < threshold;
  return bad ? '#DC2626' : 'var(--color-success)';
}

// ── Yardımcı: Uyarı ikonu (inline SVG — lucide-react FAZ 4'te eklenecek) ────
function TriangleAlertIcon() {
  return (
    <svg width="10" height="10" viewBox="0 0 24 24" fill="none"
      stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"
      style={{ flexShrink: 0 }}>
      <path d="M10.29 3.86 1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/>
      <line x1="12" y1="9" x2="12" y2="13"/>
      <line x1="12" y1="17" x2="12.01" y2="17"/>
    </svg>
  );
}

// ── Yardımcı: KPI kartı uyarı alt metni ─────────────────────────────────────
function ThresholdBadge({ label }) {
  return (
    <span style={{
      display: 'inline-flex', alignItems: 'center', gap: 3,
      fontSize: 10, fontWeight: 700,
      color: '#DC2626',
      padding: '2px 6px',
      borderRadius: 99,
      background: 'rgba(220,38,38,0.08)',
    }}>
      <TriangleAlertIcon />
      {label}
    </span>
  );
}

// ── Okuma kılavuzu şeridi ────────────────────────────────────────────────────
function ReadingGuide({ text }) {
  return (
    <div style={{
      margin: '8px 0 0',
      padding: '8px 12px',
      background: 'var(--color-bg-page)',
      borderLeft: '3px solid var(--color-brand)',
      borderRadius: '0 6px 6px 0',
      fontSize: 11.5,
      color: 'var(--color-text-secondary)',
      lineHeight: 1.5,
    }}>
      {text}
    </div>
  );
}

// ── Ana bileşen ───────────────────────────────────────────────────────────────
export default function Traffic() {
  const { apiParams, setFilter, filters } = useFilters();
  const selectedChannel = filters.channel;

  const [kpi, setKpi]               = useState(null);
  const [prevKpi, setPrevKpi]       = useState(null);
  const [trend, setTrend]           = useState([]);
  const [channels, setChannels]     = useState([]);
  const [loadingKpi, setLoadingKpi]       = useState(true);
  const [loadingTrend, setLoadingTrend]   = useState(true);
  const [loadingChannel, setLoadingChannel] = useState(true);
  const [hiddenWidgets, setHiddenWidgets] = useState(() => {
    try { const s = localStorage.getItem('traffic_hidden_widgets'); return s ? new Set(JSON.parse(s)) : new Set(); } catch { return new Set(); }
  });
  const [showWidgetPanel, setShowWidgetPanel] = useState(false);
  const toggleWidget = (key) => {
    setHiddenWidgets(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      localStorage.setItem('traffic_hidden_widgets', JSON.stringify([...next]));
      return next;
    });
  };
  const resetWidgets = () => { setHiddenWidgets(new Set()); localStorage.removeItem('traffic_hidden_widgets'); };

  const fetchAll = useCallback(async () => {
    setLoadingKpi(true); setLoadingTrend(true); setLoadingChannel(true);
    const { date_from, date_to } = apiParams;
    let prevParams = null;
    if (date_from && date_to) {
      const from = new Date(date_from);
      const days = Math.round((new Date(date_to) - from) / (1000 * 60 * 60 * 24));
      const prevTo   = new Date(from); prevTo.setDate(prevTo.getDate() - 1);
      const prevFrom = new Date(prevTo); prevFrom.setDate(prevFrom.getDate() - days);
      prevParams = { date_from: prevFrom.toISOString().split('T')[0], date_to: prevTo.toISOString().split('T')[0] };
    }
    const [kpiRes, prevKpiRes, trendRes, channelRes] = await Promise.allSettled([
      getKpiSummary(apiParams),
      prevParams ? getKpiSummary(prevParams) : Promise.resolve(null),
      getDashboardTrend(apiParams),
      getChannelPerformance(apiParams),
    ]);
    if (kpiRes.status === 'fulfilled') setKpi(kpiRes.value.data.data);
    setPrevKpi(prevKpiRes?.status === 'fulfilled' && prevKpiRes.value ? prevKpiRes.value.data.data : null);
    setLoadingKpi(false);
    if (trendRes.status === 'fulfilled')   setTrend(trendRes.value.data.data.rows ?? []);
    setLoadingTrend(false);
    if (channelRes.status === 'fulfilled') setChannels(channelRes.value.data.data.rows ?? []);
    setLoadingChannel(false);
  }, [apiParams]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  // ── Trend verisi agregasyonu ─────────────────────────────────────────────
  const trendByDate = {};
  trend.forEach(r => {
    const d = (r.date ?? '').toString().split('T')[0];
    if (!trendByDate[d]) trendByDate[d] = { date: d, sessions: 0, bounce_rate_sum: 0 };
    const s = Number(r.sessions) || 0;
    trendByDate[d].sessions += s;
    // weighted sum — bölen sessions toplamı
    trendByDate[d].bounce_rate_sum += (Number(r.bounce_rate) || 0) * s;
  });
  const trendAgg = Object.values(trendByDate)
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(r => ({
      ...r,
      bounce_rate: r.sessions > 0 ? r.bounce_rate_sum / r.sessions : 0,
    }));

  // ── KPI değerleri ────────────────────────────────────────────────────────
  const totalSessions  = kpi?.traffic?.total_sessions;
  const bounceRate     = kpi?.traffic?.avg_bounce_rate;
  const sessionDur     = kpi?.traffic?.avg_session_duration;
  const pagesPerSess   = kpi?.traffic?.avg_pages_per_session;
  const totalOrders    = kpi?.sales?.total_orders;
  const cvr            = totalOrders && totalSessions
    ? totalOrders / totalSessions : null;

  // ── Kanal bazlı bar chart verisi ─────────────────────────────────────────
  // Her kanal için 3 bar: Oturum (normalised) / Bounce Rate / CVR
  // Farklı birimler → normalize değil, ayrı renk ile gösteriliyor
  // Bounce rate yüksek kanallar → turuncu/kırmızı ton
  const channelLabels  = channels.map(r => r.channel_group);
  const channelSessions = channels.map(r => Number(r.sessions) || 0);
  const channelBounce  = channels.map(r => Number(r.avg_bounce_rate) || 0);
  const channelCvr     = channels.map(r => Number(r.conversion_rate) || 0);

  // Bounce rate yüksekse bar kırmızı/turuncu, değilse standart renk
  const bounceBarColors = channels.map(r => {
    const br = Number(r.avg_bounce_rate) || 0;
    if (br > BOUNCE_WARN_THRESHOLD) return '#DC2626';
    if (br > 0.45) return '#F79009';
    return '#7A5AF8';
  });

  // ── Seçili kanal opaklık mantığı (session bar için) ──────────────────────
  const sessionBarColors = channels.map(r => {
    const base = '#2E90FA';
    if (selectedChannel && r.channel_group !== selectedChannel) return base + '44';
    return base;
  });

  // ── Excel butonu ──────────────────────────────────────────────────────────
  const handleExport = () => {
    const pk = prevKpi?.traffic ?? {};
    const ps = prevKpi?.sales   ?? {};
    const prevSessions  = pk.total_sessions;
    const prevBounce    = pk.avg_bounce_rate;
    const prevPages     = pk.avg_pages_per_session;
    const prevDur       = pk.avg_session_duration;
    const prevCvr       = ps.total_orders && pk.total_sessions
      ? ps.total_orders / pk.total_sessions : null;

    const kpiRows = [
      { label: 'Toplam Oturum',          value: totalSessions != null ? Number(totalSessions) : null, prevValue: prevSessions != null ? Number(prevSessions) : null, format: 'integer' },
      { label: 'Hemen Çıkma Oranı',      value: bounceRate   != null ? Number(bounceRate)   : null, prevValue: prevBounce  != null ? Number(prevBounce)  : null, format: 'percent' },
      { label: 'Dönüşüm Oranı (CVR)',    value: cvr          != null ? Number(cvr)          : null, prevValue: prevCvr     != null ? Number(prevCvr)     : null, format: 'percent' },
      { label: 'Sayfa / Oturum',         value: pagesPerSess != null ? Number(pagesPerSess) : null, prevValue: prevPages   != null ? Number(prevPages)   : null, format: 'decimal' },
      { label: 'Ort. Oturum Süresi (s)', value: sessionDur   != null ? Number(sessionDur)   : null, prevValue: prevDur     != null ? Number(prevDur)     : null, format: 'integer' },
    ];

    const trendCols = [
      { key: 'date',        label: 'Tarih',        format: 'date'    },
      { key: 'sessions',    label: 'Oturum',       format: 'integer' },
      { key: 'bounce_rate', label: 'Bounce Rate',  format: 'percent' },
    ];
    const trendRows = trendAgg.map(r => ({
      date:        r.date,
      sessions:    r.sessions,
      bounce_rate: r.bounce_rate,
    }));

    exportFullReport(
      [
        { data: channels, columns: EXCEL_COLS,  sheetName: 'Kanal Bazlı Trafik' },
        { data: trendRows, columns: trendCols,  sheetName: 'Günlük Trend'        },
      ],
      'trafik',
      {
        filters:    apiParams,
        reportName: 'Trafik Analizi Raporu',
        kpiRows,
      }
    );
  };

  const trafficActions = (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <button onClick={() => setShowWidgetPanel(p => !p)} className={`btn btn-secondary btn-sm${showWidgetPanel ? ' active' : ''}`} style={{ gap: 5, position: 'relative' }} title="Görünümü Özelleştir">
        <EyeIcon /> Görünümü Özelleştir
        {hiddenWidgets.size > 0 && <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 16, height: 16, borderRadius: '50%', background: 'var(--color-brand)', color: '#fff', fontSize: 9, fontWeight: 700, marginLeft: 2 }}>{hiddenWidgets.size}</span>}
      </button>
      <button className="btn btn-secondary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: 6 }} onClick={handleExport} disabled={channels.length === 0}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        Excel İndir
      </button>
    </div>
  );

  return (
    <PageWrapper title="Trafik" subtitle="Oturum, kullanıcı ve davranış metrikleri" actions={trafficActions}>
      <div style={{ marginBottom: 28 }}><FilterPanel show={['date', 'channel', 'device', 'city']} /></div>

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
          {hiddenWidgets.size > 0 && <button onClick={resetWidgets} style={{ marginLeft: 'auto', padding: '4px 12px', borderRadius: 6, fontSize: 11, fontWeight: 600, border: '1px solid var(--color-border)', background: 'transparent', color: 'var(--color-text-muted)', cursor: 'pointer' }}>Tümünü Göster</button>}
        </div>
      )}

      {/* ── KPI Kartları — 5 kart ─────────────────────────────────────────── */}
      {!hiddenWidgets.has('kpi_cards') && <KpiGrid title="Trafik Özeti">
        {/* 1. Toplam Oturum */}
        <KpiCard
          label="Toplam Oturum"
          value={formatNumber(totalSessions)}
          loading={loadingKpi}
          color="var(--color-brand)"
        />

        {/* 2. Hemen Çıkma — uyarı eşiği */}
        <KpiCard
          label="Hemen Çıkma"
          value={formatPercent(bounceRate)}
          loading={loadingKpi}
          color={getThresholdColor(bounceRate, BOUNCE_WARN_THRESHOLD, true)}
          subtitle={bounceRate > BOUNCE_WARN_THRESHOLD
            ? <ThresholdBadge label="⚠ Yüksek Çıkış" />
            : null}
        />

        {/* 3. Dönüşüm Oranı — uyarı eşiği */}
        <KpiCard
          label="Dönüşüm Oranı (CVR)"
          value={formatPercent(cvr)}
          loading={loadingKpi}
          color={getThresholdColor(cvr, CVR_WARN_THRESHOLD, false)}
          subtitle={cvr != null && cvr < CVR_WARN_THRESHOLD
            ? <ThresholdBadge label="⚠ Düşük Dönüşüm" />
            : null}
        />

        {/* 4. Sayfa Başı Süre */}
        <KpiCard
          label="Sayfa Başı Süre"
          value={formatDuration(sessionDur)}
          loading={loadingKpi}
          color="var(--color-brand)"
        />

        {/* 5. Sayfa / Oturum — uyarı eşiği */}
        <KpiCard
          label="Sayfa / Oturum"
          value={pagesPerSess != null && !isNaN(pagesPerSess)
            ? `${new Intl.NumberFormat('tr-TR', { maximumFractionDigits: 1 }).format(pagesPerSess)}`
            : '—'}
          loading={loadingKpi}
          color={getThresholdColor(pagesPerSess, PAGES_WARN_THRESHOLD, false)}
          subtitle={pagesPerSess != null && pagesPerSess < PAGES_WARN_THRESHOLD
            ? <ThresholdBadge label="⚠ Düşük Gezinti" />
            : null}
        />
      </KpiGrid>}

      {/* ── Okuma Kılavuzu + Trafik Trendi ───────────────────────────────── */}
      {!hiddenWidgets.has('trend_chart') && <>
      <ReadingGuide text="Bu metrikleri birlikte değerlendirmek isteyebilirsiniz — Bounce Rate düşük ama CVR de düşükse kullanıcı geziyor ama satın almıyor olabilir. Sayfa/Oturum 2'nin altındaysa ziyaretçilerin içerikle yeterince etkileşime girmediği düşünülebilir." />
      <div style={{ marginTop: 28, marginBottom: 24 }}>
        <LineChart
          title="Oturum & Bounce Rate Trendi"
          subtitle="Sol: Oturum hacmi   |   Sağ: Hemen çıkma oranı"
          labels={trendAgg.map(r => formatDate(r.date))}
          datasets={[
            {
              label: 'Oturum',
              data: trendAgg.map(r => r.sessions),
              color: '#2E90FA',
              fill: true,
            },
            {
              label: 'Hemen Çıkma',
              data: trendAgg.map(r => r.bounce_rate),
              color: '#DC2626',
              borderDash: [5, 3],
            },
          ]}
          height={290}
          loading={loadingTrend}
          dualY
          yTickFormatter={v => formatNumber(v)}
          y2Formatter={v => `%${(v * 100).toFixed(1)}`}
          footer="Trafik artıyor ama Bounce Rate de artıyorsa → kalitesiz trafik sinyali"
        />
      </div></>}

      {/* ── Kanal Bazlı Performans — 3 bar: Oturum / Bounce Rate / CVR ─────── */}
      {!hiddenWidgets.has('channel_bar') && <div style={{ marginBottom: 24 }}>
        <BarChart
          title="Kanal Bazlı Performans"
          subtitle="Her kanal için Oturum / Bounce Rate / Dönüşüm Oranı — yüksek bounce rate kırmızı/turuncu gösterilir"
          labels={channelLabels}
          datasets={[
            {
              label: 'Oturum',
              data: channelSessions,
              colors: sessionBarColors,
            },
            {
              label: 'Bounce Rate (×1000)',
              data: channelBounce.map(v => Math.round(v * 1000)),
              colors: bounceBarColors,
            },
            {
              label: 'CVR (×1000)',
              data: channelCvr.map(v => Math.round(v * 1000)),
              colors: channels.map(() => '#12B76A'),
            },
          ]}
          height={280}
          loading={loadingChannel}
          onBarClick={(label) => setFilter('channel', label === selectedChannel ? '' : label)}
        />
      </div>}

      {/* ── Tablo ─────────────────────────────────────────────────────────── */}
      {!hiddenWidgets.has('traffic_table') && channels.length > 0 && (
        <div className="table-scroll" style={{ marginTop: 4 }}>
          <DataTable
            columns={[
              { key: 'channel_group',       label: 'Kanal' },
              { key: 'sessions',            label: 'Oturum',       align: 'right', render: v => formatNumber(Number(v)) },
              { key: 'users',               label: 'Kullanıcı',    align: 'right', render: v => formatNumber(Number(v)) },
              {
                key: 'conversion_rate',
                label: 'CVR',
                align: 'right',
                render: v => formatPercent(Number(v)),
              },
              {
                key: 'avg_bounce_rate',
                label: 'Hemen Çıkma',
                align: 'right',
                render: v => {
                  const val = Number(v);
                  const isHigh = val > BOUNCE_WARN_THRESHOLD;
                  return (
                    <span style={{ color: isHigh ? '#DC2626' : 'inherit', fontWeight: isHigh ? 600 : 400 }}>
                      {v != null ? formatPercent(val) : '—'}
                    </span>
                  );
                },
              },
              {
                key: 'avg_session_duration',
                label: 'Ort. Süre',
                align: 'right',
                render: v => v != null ? formatDuration(Number(v)) : '—',
              },
            ]}
            rows={channels}
            loading={loadingChannel}
            emptyText="Kanal verisi bulunamadı"
            onRowClick={(row) => setFilter('channel', row.channel_group === selectedChannel ? '' : row.channel_group)}
            activeRowKey="channel_group"
            activeRowValue={selectedChannel}
          />
        </div>
      )}
    </PageWrapper>
  );
}
