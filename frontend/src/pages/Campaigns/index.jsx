import { useEffect, useState, useCallback } from 'react';
import PageWrapper from '../../components/layout/PageWrapper';
import FilterPanel from '../../components/filters/FilterPanel';
import ScatterChart from '../../components/charts/ScatterChart';
import LineChart from '../../components/charts/LineChart';
import DataTable from '../../components/tables/DataTable';
import { useFilters } from '../../hooks/useFilters';
import {
  getCampaignPerformance, getPlatformPerformance, getDashboardTrend,
} from '../../services/api';
import { formatCurrency, formatNumber, formatPercent, formatRoas, formatCampaignName } from '../../utils/format';
import { exportFullReport } from '../../utils/exportExcel';

const EXCEL_COLS = [
  { key: 'campaign_name',  label: 'Kampanya' },
  { key: 'platform',       label: 'Platform' },
  { key: 'spend',          label: 'Harcama (₺)',   format: 'currency' },
  { key: 'revenue',        label: 'Ciro (₺)',      format: 'currency' },
  { key: 'avg_order_value',label: 'Ort. Sepet (₺)',format: 'currency' },
  { key: 'roas',           label: 'ROAS',           format: 'decimal' },
  { key: 'impressions',    label: 'Gösterim',       format: 'integer' },
  { key: 'clicks',         label: 'Tıklama',        format: 'integer' },
  { key: 'ctr',            label: 'CTR',            format: 'percent' },
  { key: 'cpc',            label: 'TBM (₺)',        format: 'currency' },
];

const WIDGET_DEFS = [
  { key: 'platform_cards', label: 'Platform Kartları' },
  { key: 'scatter_chart',  label: 'ROAS Dağılımı' },
  { key: 'trend_chart',    label: 'Kampanya Trendi' },
  { key: 'campaign_table', label: 'Kampanya Tablosu' },
];

const EyeIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
);

const MONTHS_TR = ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];
function formatMonth(dateStr) {
  const d = (dateStr ?? '').toString().split('T')[0];
  const [y, m] = d.split('-');
  return `${MONTHS_TR[parseInt(m, 10) - 1]} '${y?.slice(2)}`;
}

function getPrevPeriodParams(apiParams) {
  const { date_from, date_to } = apiParams;
  if (!date_from || !date_to) return null;
  const from = new Date(date_from);
  const to   = new Date(date_to);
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

function fmtK(v) {
  const n = Number(v);
  if (n >= 1_000_000) return `₺${(n / 1_000_000).toFixed(1)}M`;
  if (n >= 1_000) return `₺${Math.round(n / 1_000)}K`;
  return `₺${Math.round(n)}`;
}

export default function Campaigns() {
  const { apiParams } = useFilters();
  const [campaigns,        setCampaigns]        = useState([]);
  const [platforms,        setPlatforms]        = useState([]);
  const [prevPlatforms,    setPrevPlatforms]    = useState([]);
  const [loading,          setLoading]          = useState(true);
  const [loadingPlatform,  setLoadingPlatform]  = useState(true);
  const [selectedCampaign, setSelectedCampaign] = useState(null);
  const [roasTrend,        setRoasTrend]        = useState([]);
  const [loadingTrend,     setLoadingTrend]     = useState(false);
  const [search,           setSearch]           = useState('');
  const [hiddenWidgets, setHiddenWidgets] = useState(() => {
    try { const s = localStorage.getItem('campaigns_hidden_widgets'); return s ? new Set(JSON.parse(s)) : new Set(); } catch { return new Set(); }
  });
  const [showWidgetPanel, setShowWidgetPanel] = useState(false);
  const toggleWidget = (key) => {
    setHiddenWidgets(prev => {
      const next = new Set(prev);
      if (next.has(key)) next.delete(key); else next.add(key);
      localStorage.setItem('campaigns_hidden_widgets', JSON.stringify([...next]));
      return next;
    });
  };
  const resetWidgets = () => { setHiddenWidgets(new Set()); localStorage.removeItem('campaigns_hidden_widgets'); };

  const fetchAll = useCallback(async () => {
    setLoading(true); setLoadingPlatform(true);
    const prevParams = getPrevPeriodParams(apiParams);
    const [campRes, platRes, prevPlatRes] = await Promise.allSettled([
      getCampaignPerformance(apiParams),
      getPlatformPerformance(apiParams),
      prevParams ? getPlatformPerformance(prevParams) : Promise.resolve(null),
    ]);
    if (campRes.status === 'fulfilled') setCampaigns(campRes.value.data.data.rows ?? []);
    setLoading(false);
    if (platRes.status === 'fulfilled') setPlatforms(platRes.value.data.data.rows ?? []);
    setPrevPlatforms(prevPlatRes?.status === 'fulfilled' && prevPlatRes.value ? prevPlatRes.value.data.data.rows ?? [] : []);
    setLoadingPlatform(false);
  }, [apiParams]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleCampaignClick = async (row) => {
    const name = row.campaign_name;
    if (selectedCampaign === name) { setSelectedCampaign(null); setRoasTrend([]); return; }
    setSelectedCampaign(name);
    setLoadingTrend(true);
    try {
      const res = await getDashboardTrend({ ...apiParams, campaign: name });
      const rows = res.data.data.rows ?? [];
      // Aylık grupla
      const byMonth = {};
      rows.forEach(r => {
        const d = (r.date ?? '').toString().split('T')[0];
        const month = d.slice(0, 7);
        if (!byMonth[month]) byMonth[month] = { date: month, spend: 0, revenue: 0 };
        byMonth[month].spend   += Number(r.spend)       || 0;
        byMonth[month].revenue += Number(r.net_revenue) || 0;
      });
      setRoasTrend(Object.values(byMonth).sort((a, b) => a.date.localeCompare(b.date)));
    } catch (_) { setRoasTrend([]); }
    setLoadingTrend(false);
  };

  const meta   = platforms.find(p => p.platform === 'meta')   ?? {};
  const google = platforms.find(p => p.platform === 'google') ?? {};

  /* ── Scatter verileri ── */
  const scatterMeta = campaigns
    .filter(r => r.platform === 'meta' && Number(r.spend) > 0)
    .map(r => ({
      x: Number(r.spend), y: Number(r.roas) || 0, r: Number(r.revenue),
      label: r.campaign_name,
      meta: { 'Ciro': formatCurrency(Number(r.revenue)), 'Harcama': formatCurrency(Number(r.spend)) },
    }));
  const scatterGoogle = campaigns
    .filter(r => r.platform === 'google' && Number(r.spend) > 0)
    .map(r => ({
      x: Number(r.spend), y: Number(r.roas) || 0, r: Number(r.revenue),
      label: r.campaign_name,
      meta: { 'Ciro': formatCurrency(Number(r.revenue)), 'Harcama': formatCurrency(Number(r.spend)) },
    }));

  /* ── ROAS trend grafik verileri ── */
  const trendLabels = roasTrend.map(r => formatMonth(r.date));
  const trendRoas   = roasTrend.map(r => r.spend > 0 ? +(r.revenue / r.spend).toFixed(2) : null);

  const handleExport = () => {
    const prevMeta   = prevPlatforms.find(p => p.platform === 'meta')   ?? {};
    const prevGoogle = prevPlatforms.find(p => p.platform === 'google') ?? {};
    const kpiRows = [
      { label: 'Meta — Harcama',    value: meta.total_spend   != null ? Number(meta.total_spend)   : null, prevValue: prevMeta.total_spend   != null ? Number(prevMeta.total_spend)   : null, format: 'currency' },
      { label: 'Meta — ROAS',       value: meta.roas          != null ? Number(meta.roas)           : null, prevValue: prevMeta.roas          != null ? Number(prevMeta.roas)           : null, format: 'decimal'  },
      { label: 'Meta — CTR',        value: meta.ctr           != null ? Number(meta.ctr)            : null, prevValue: prevMeta.ctr           != null ? Number(prevMeta.ctr)            : null, format: 'percent'  },
      { label: 'Google — Harcama',  value: google.total_spend != null ? Number(google.total_spend) : null, prevValue: prevGoogle.total_spend != null ? Number(prevGoogle.total_spend) : null, format: 'currency' },
      { label: 'Google — ROAS',     value: google.roas        != null ? Number(google.roas)         : null, prevValue: prevGoogle.roas        != null ? Number(prevGoogle.roas)         : null, format: 'decimal'  },
      { label: 'Google — CTR',      value: google.ctr         != null ? Number(google.ctr)          : null, prevValue: prevGoogle.ctr         != null ? Number(prevGoogle.ctr)          : null, format: 'percent'  },
    ];
    exportFullReport(
      [{ data: campaigns, columns: EXCEL_COLS, sheetName: 'Kampanya Listesi' }],
      'kampanyalar',
      {
        filters:    apiParams,
        reportName: 'Kampanyalar Raporu',
        kpiRows,
      }
    );
  };

  const campaignActions = (
    <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
      <button onClick={() => setShowWidgetPanel(p => !p)} className={`btn btn-secondary btn-sm${showWidgetPanel ? ' active' : ''}`} style={{ gap: 5, position: 'relative' }} title="Görünümü Özelleştir">
        <EyeIcon /> Görünümü Özelleştir
        {hiddenWidgets.size > 0 && <span style={{ display: 'inline-flex', alignItems: 'center', justifyContent: 'center', width: 16, height: 16, borderRadius: '50%', background: 'var(--color-brand)', color: '#fff', fontSize: 9, fontWeight: 700, marginLeft: 2 }}>{hiddenWidgets.size}</span>}
      </button>
      <button onClick={handleExport} disabled={campaigns.length === 0} className="btn btn-secondary btn-sm" style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/>
        </svg>
        Excel İndir
      </button>
    </div>
  );

  const PLATFORM_ICONS = {
    'Meta Ads': (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/>
        <line x1="8.59" y1="13.51" x2="15.42" y2="17.49"/>
        <line x1="15.41" y1="6.51" x2="8.59" y2="10.49"/>
      </svg>
    ),
    'Google Ads': (
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
      </svg>
    ),
  };

  function PlatformCard({ label, color, data, loading: ld }) {
    const cpc = Number(data.spend) > 0 && Number(data.clicks) > 0
      ? Number(data.spend) / Number(data.clicks)
      : null;
    const items = [
      { label: 'Harcama',         value: formatCurrency(Number(data.spend)) },
      { label: 'ROAS',            title: 'Reklam Harcaması Getirisi (Gelir ÷ Harcama)', value: formatRoas(Number(data.roas)) },
      { label: 'CTR',             title: 'Tıklama Oranı: Tıklama ÷ Gösterim',           value: formatPercent(Number(data.ctr)) },
      { label: 'Tıklama',         value: formatNumber(Number(data.clicks)) },
      { label: 'CPC',             title: 'Tıklama Başına Maliyet (Harcama ÷ Tıklama)',  value: cpc != null ? formatCurrency(cpc) : '—' },
      { label: 'Kampanya Sayısı', value: data.campaign_count != null ? formatNumber(Number(data.campaign_count)) : '—' },
    ];
    return (
      <div style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 12, padding: '16px 20px', borderTop: `3px solid ${color}` }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 7, marginBottom: 14, color }}>
          {PLATFORM_ICONS[label]}
          <p style={{ fontSize: 11, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.05em', margin: 0 }}>{label}</p>
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px 8px' }}>
          {items.map(({ label: l, title: t, value }) => (
            <div key={l}>
              <p title={t} style={{ fontSize: 9.5, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '.04em', color: 'var(--color-text-muted)', marginBottom: 3 }}>{l}</p>
              <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--color-text-primary)', fontVariantNumeric: 'tabular-nums' }}>
                {ld ? '—' : value}
              </p>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <PageWrapper title="Kampanyalar" subtitle="Harcama, gelir ve ROAS bazlı kampanya analizi" actions={campaignActions}>
      <div style={{ marginBottom: 28 }}><FilterPanel show={['date', 'campaign', 'advanced']} /></div>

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

      {/* ── Platform Özet Kartları ── */}
      {!hiddenWidgets.has('platform_cards') && <div className="grid-2col" style={{ marginBottom: 24 }}>
        <PlatformCard label="Meta Ads"    color="#2E7EC1" data={meta}   loading={loadingPlatform} />
        <PlatformCard label="Google Ads"  color="#1A4D8F" data={google} loading={loadingPlatform} />
      </div>}

      {/* ── Scatter Plot ── */}
      {!hiddenWidgets.has('scatter_chart') && <div style={{ marginBottom: 24 }}>
        <ScatterChart
          title="Kampanya Performansı — Harcama vs ROAS"
          subtitle="Baloncuk büyüklüğü: Ciro · Yeşil çizgi: 5x ROAS hedefi (harcanan her 1 ₺ için 5 ₺ gelir) · Tıklayınca ROAS trendi açılır"
          datasets={[
            ...(scatterMeta.length   ? [{ label: 'Meta',   points: scatterMeta,   color: '#2E7EC1' }] : []),
            ...(scatterGoogle.length ? [{ label: 'Google', points: scatterGoogle, color: '#1A4D8F' }] : []),
          ]}
          xLabel="Harcama (₺)"
          yLabel="ROAS"
          height={320}
          loading={loading}
          referenceY={5}
          referenceLabel="Hedef 5x"
          xFormatter={fmtK}
          yFormatter={v => `${v.toFixed(1)}x`}
          onPointClick={(point) => {
            const row = campaigns.find(c => c.campaign_name === point.label);
            if (row) handleCampaignClick(row);
          }}
        />
      </div>}

      {/* ── Seçili Kampanya ROAS Trendi ── */}
      {!hiddenWidgets.has('trend_chart') && selectedCampaign && (
        <div style={{ marginBottom: 24, border: '1px solid var(--color-brand-border)', borderRadius: 12, background: 'var(--color-bg-card)', overflow: 'hidden' }}>
          <div style={{ padding: '12px 20px', borderBottom: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <div>
              <p style={{ fontSize: 13, fontWeight: 700, color: 'var(--color-text-primary)' }}>{selectedCampaign} — Aylık ROAS Trendi</p>
              <p style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 2 }}>Bu kampanyanın zaman içindeki ROAS değişimi</p>
            </div>
            <button onClick={() => { setSelectedCampaign(null); setRoasTrend([]); }}
              style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 18, color: 'var(--color-text-muted)', lineHeight: 1, padding: '0 4px' }}>×</button>
          </div>
          <div style={{ padding: 16 }}>
            <LineChart
              labels={trendLabels}
              datasets={[{ label: 'ROAS', data: trendRoas, color: '#7A5AF8', fill: true }]}
              height={180}
              loading={loadingTrend}
              yTickFormatter={v => `${Number(v).toFixed(1)}x`}
            />
          </div>
        </div>
      )}

      {/* ── Kampanya Tablosu ── */}
      {!hiddenWidgets.has('campaign_table') && <><div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10 }}>
        <div style={{ position: 'relative', flex: 1, maxWidth: 320 }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
            style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)', pointerEvents: 'none' }}>
            <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
          </svg>
          <input
            type="text"
            value={search}
            onChange={e => setSearch(e.target.value)}
            placeholder="Kampanya ara..."
            style={{
              width: '100%', padding: '7px 10px 7px 32px', fontSize: 13,
              background: 'var(--color-bg-card)', border: '1px solid var(--color-border)',
              borderRadius: 8, color: 'var(--color-text-primary)', outline: 'none', fontFamily: 'inherit',
            }}
          />
        </div>
        {search && (
          <button onClick={() => setSearch('')}
            style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: 12, color: 'var(--color-text-muted)' }}>
            Temizle ×
          </button>
        )}
      </div>
      <DataTable
        columns={[
          { key: 'campaign_name', label: 'Kampanya', render: v => formatCampaignName(v) },
          { key: 'platform', label: 'Platform', render: v => (
            <span style={{ display: 'inline-block', padding: '1px 8px', borderRadius: 4, fontSize: 11, fontWeight: 700,
              background: v === 'meta' ? '#EFF6FF' : '#E8EEF8', color: v === 'meta' ? '#2E7EC1' : '#1A4D8F' }}>
              {v === 'meta' ? 'Meta' : 'Google'}
            </span>
          )},
          { key: 'spend',   label: 'Harcama', align: 'right', render: v => formatCurrency(Number(v)) },
          { key: 'revenue', label: 'Ciro',     align: 'right', render: v => formatCurrency(Number(v)) },
          { key: 'roas',    label: <abbr title="Reklam Harcaması Getirisi (Gelir ÷ Harcama)" style={{ textDecoration: 'none', borderBottom: '1px dotted currentColor' }}>ROAS</abbr>,     align: 'right', render: v => {
            const n = Number(v);
            if (isNaN(n) || n === 0) return <span style={{ color: 'var(--color-text-muted)' }}>—</span>;
            const color = n >= 5 ? 'var(--color-success)' : n >= 2 ? 'var(--color-warning)' : 'var(--color-danger)';
            const bg    = n >= 5 ? 'var(--color-success-bg)' : n >= 2 ? 'var(--color-warning-bg)' : 'var(--color-danger-bg)';
            return <span style={{ padding: '1px 7px', borderRadius: 4, fontSize: 11, fontWeight: 700, background: bg, color }}>{formatRoas(n)}</span>;
          }},
          { key: 'impressions', label: 'Gösterim', align: 'right', render: v => formatNumber(Number(v)) },
          { key: 'clicks',      label: 'Tıklama',  align: 'right', render: v => formatNumber(Number(v)) },
          { key: 'ctr',         label: <abbr title="CTR — Tıklama Oranı: Tıklama ÷ Gösterim" style={{ textDecoration: 'none', borderBottom: '1px dotted currentColor' }}>CTR</abbr>, align: 'right', render: v => v != null ? formatPercent(Number(v)) : '—' },
        ]}
        rows={search
          ? campaigns.filter(c => formatCampaignName(c.campaign_name).toLowerCase().includes(search.toLowerCase()))
          : campaigns}
        loading={loading}
        pageSize={15}
        emptyText={search ? `"${search}" ile eşleşen kampanya bulunamadı` : 'Kampanya verisi bulunamadı'}
        onRowClick={handleCampaignClick}
        activeRowKey="campaign_name"
        activeRowValue={selectedCampaign}
      /></>}
    </PageWrapper>
  );
}
