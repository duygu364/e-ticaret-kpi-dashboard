import { useEffect, useState, useCallback } from 'react';
import PageWrapper from '../../components/layout/PageWrapper';
import FilterPanel from '../../components/filters/FilterPanel';
import KpiCard from '../../components/kpi/KpiCard';
import FunnelChart from '../../components/charts/FunnelChart';
import { useFilters } from '../../hooks/useFilters';
import { getFunnel } from '../../services/api';
import { formatNumber, formatPercent } from '../../utils/format';
import { exportFullReport } from '../../utils/exportExcel';

const EXCEL_COLS = [
  { key: 'adim',            label: 'Adım' },
  { key: 'kullanici',       label: 'Kullanıcı',            format: 'integer' },
  { key: 'oran',            label: 'Önceki Adıma Göre',    format: 'percent' },
  { key: 'cumulative_rate', label: 'Kümülatif Oran',       format: 'percent' },
  { key: 'drop_off_count',  label: 'Kaybedilen Kullanıcı', format: 'integer' },
  { key: 'drop_off_rate',   label: 'Kayıp Oranı',          format: 'percent' },
];

const STEP_LABELS = {
  session_start:  'Oturum Başlangıcı',
  view_item:      'Ürün Görüntüleme',
  add_to_cart:    'Sepete Ekle',
  begin_checkout: 'Ödeme Başlat',
  purchase:       'Satın Alma',
  conversion:     'Dönüşüm (GA4)',
};

function getPrevPeriodParams(dateFrom, dateTo) {
  if (!dateFrom || !dateTo) return null;
  const d1 = new Date(dateFrom);
  const d2 = new Date(dateTo);
  const diffTime = Math.abs(d2 - d1);
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  
  const prevTo = new Date(d1);
  prevTo.setDate(prevTo.getDate() - 1);
  const prevFrom = new Date(prevTo);
  prevFrom.setDate(prevFrom.getDate() - diffDays);

  return {
    date_from: prevFrom.toISOString().split('T')[0],
    date_to: prevTo.toISOString().split('T')[0]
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

function ReadingGuide({ text }) {
  return (
    <div style={{
      margin: '8px 0 20px',
      padding: '10px 14px',
      background: 'var(--color-info-bg)',
      borderLeft: '3px solid var(--color-info)',
      borderRadius: '0 6px 6px 0',
      fontSize: 12,
      fontWeight: 500,
      color: '#1e4f8b',
      lineHeight: 1.5,
      display: 'flex',
      gap: 10,
      alignItems: 'flex-start'
    }}>
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, marginTop: 1 }}>
        <path d="m12 3-1.912 5.813a2 2 0 0 1-1.275 1.275L3 12l5.813 1.912a2 2 0 0 1 1.275 1.275L12 21l1.912-5.813a2 2 0 0 1 1.275-1.275L21 12l-5.813-1.912a2 2 0 0 1-1.275-1.275L12 3Z"/>
      </svg>
      <div>{text}</div>
    </div>
  );
}

const WIDGET_DEFS = [
  { key: 'kpi_cards',    label: 'KPI Kartları' },
  { key: 'funnel_chart', label: 'Dönüşüm Hunisi' },
];

const EyeIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/>
    <circle cx="12" cy="12" r="3"/>
  </svg>
);

export default function Funnel() {
  const { apiParams } = useFilters();
  const [steps, setSteps] = useState([]);
  const [prevSteps, setPrevSteps] = useState([]);
  const [loading, setLoading] = useState(true);
  const [hiddenWidgets, setHiddenWidgets] = useState(() => {
    try { const s = localStorage.getItem('funnel_hidden_widgets'); return s ? new Set(JSON.parse(s)) : new Set(); } catch { return new Set(); }
  });
  const [showWidgetPanel, setShowWidgetPanel] = useState(false);
  const toggleWidget = (key) => {
    setHiddenWidgets(prev => {
      const next = new Set(prev); if (next.has(key)) next.delete(key); else next.add(key);
      localStorage.setItem('funnel_hidden_widgets', JSON.stringify([...next])); return next;
    });
  };
  const resetWidgets = () => { setHiddenWidgets(new Set()); localStorage.removeItem('funnel_hidden_widgets'); };

  const fetchAll = useCallback(async () => {
    setLoading(true);
    try {
      const prevParams = getPrevPeriodParams(apiParams.date_from, apiParams.date_to);
      const [res, pRes] = await Promise.allSettled([
        getFunnel(apiParams),
        prevParams ? getFunnel(prevParams) : Promise.resolve(null),
      ]);
      
      if (res.status === 'fulfilled' && res.value) {
        setSteps(res.value.data.data.funnel ?? []);
      } else {
        setSteps([]);
      }
      
      if (pRes.status === 'fulfilled' && pRes.value) {
        setPrevSteps(pRes.value.data.data.funnel ?? []);
      } else {
        setPrevSteps([]);
      }
    } catch (_) {}
    setLoading(false);
  }, [apiParams]);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  const handleExport = () => {
    const firstStepVal = steps[0]?.value || 0;
    const tableData = steps.map((s, i) => {
      const prevVal      = i > 0 ? steps[i - 1].value : null;
      const dropOffCount = prevVal != null ? prevVal - s.value : null;
      const dropOffRate  = prevVal != null && prevVal > 0 ? (prevVal - s.value) / prevVal : null;
      return {
        adim:            STEP_LABELS[s.name] ?? s.name,
        kullanici:       s.value,
        oran:            i === 0 ? null : s.rate,
        cumulative_rate: firstStepVal > 0 ? s.value / firstStepVal : null,
        drop_off_count:  i === 0 ? null : dropOffCount,
        drop_off_rate:   i === 0 ? null : dropOffRate,
      };
    });
    const kpiRows = [
      { label: 'Genel Dönüşüm Oranı', value: currKpi.cvr > 0 ? Number(currKpi.cvr) : null,       prevValue: prevKpi.cvr > 0 ? Number(prevKpi.cvr) : null,             format: 'percent' },
      { label: 'Sepete Ekleme Oranı', value: currKpi.cartRate > 0 ? Number(currKpi.cartRate) : null, prevValue: prevKpi.cartRate > 0 ? Number(prevKpi.cartRate) : null, format: 'percent' },
      { label: 'Sepet Terk Oranı',    value: currKpi.abandonRate > 0 ? Number(currKpi.abandonRate) : null, prevValue: prevKpi.abandonRate > 0 ? Number(prevKpi.abandonRate) : null, format: 'percent' },
      { label: 'Toplam Oturum',       value: currKpi.sessions > 0 ? Number(currKpi.sessions) : null, prevValue: prevKpi.sessions > 0 ? Number(prevKpi.sessions) : null, format: 'integer' },
    ];
    exportFullReport(
      [{ data: tableData, columns: EXCEL_COLS, sheetName: 'Funnel Adımları' }],
      'donusum_hunisi',
      {
        filters: apiParams,
        reportName: 'Dönüşüm Hunisi Raporu',
        kpiRows,
      }
    );
  };

  const funnelActions = (
    <div style={{ display: 'flex', gap: 8 }}>
      <button
        className="btn btn-secondary btn-sm"
        style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        onClick={() => setShowWidgetPanel(p => !p)}
      >
        <EyeIcon /> Görünümü Özelleştir
      </button>
      <button
        className="btn btn-secondary btn-sm"
        style={{ display: 'flex', alignItems: 'center', gap: 6 }}
        onClick={handleExport}
        disabled={steps.length === 0}
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
        Excel İndir
      </button>
    </div>
  );

  const getKpis = (data) => {
    const s = data.find(x => x.name === 'session_start')?.value || 0;
    const c = data.find(x => x.name === 'add_to_cart')?.value || 0;
    const p = data.find(x => x.name === 'purchase')?.value || 0;
    
    return {
      sessions: s,
      cartRate: s > 0 ? c / s : 0,
      abandonRate: c > 0 ? (c - p) / c : 0,
      cvr: s > 0 ? p / s : 0
    };
  };

  const currKpi = getKpis(steps);
  const prevKpi = getKpis(prevSteps);

  const getTrendNumber = (curr, prev) => {
    if (prev === 0) return null;
    return (curr - prev) / prev;
  };

  let maxDropIdx = -1;
  let maxDropRate = -1;
  let maxDropStepName = '';
  for (let i = 1; i < steps.length; i++) {
    const prevVal = steps[i-1].value;
    if (prevVal > 0) {
      const drop = 1 - (steps[i].value / prevVal);
      if (drop > maxDropRate) {
        maxDropRate = drop;
        maxDropIdx = i;
        maxDropStepName = STEP_LABELS[steps[i-1].name] + ' → ' + STEP_LABELS[steps[i].name];
      }
    }
  }

  const insightText = maxDropIdx > -1 
    ? `Verilere göre, en yüksek müşteri kaybı (%${(maxDropRate * 100).toFixed(1)}) "${maxDropStepName}" aşamasında gerçekleşiyor. Bu kayıp, ilgili adımdaki fiyatlandırma, teknik altyapı veya kullanıcı deneyimi sorunlarından kaynaklanıyor olabilir. Bu adımı detaylıca incelemeniz genel dönüşüm oranlarınızı iyileştirebilir.`
    : 'Dönüşüm hunisi verileri analiz ediliyor...';

  const dynamicPrevLabel = getPrevLabel(apiParams.date_from, apiParams.date_to);

  return (
    <PageWrapper title="Dönüşüm Hunisi" subtitle="Oturum başlangıcından satın almaya adım adım dönüşüm analizi" actions={funnelActions}>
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
            label="Toplam Oturum"
            value={formatNumber(currKpi.sessions)}
            trend={getTrendNumber(currKpi.sessions, prevKpi.sessions)}
            prevValue={formatNumber(prevKpi.sessions)}
            prevLabel={dynamicPrevLabel}
            loading={loading}
          />
          <KpiCard
            label="Sepete Ekleme Oranı"
            value={formatPercent(currKpi.cartRate)}
            trend={getTrendNumber(currKpi.cartRate, prevKpi.cartRate)}
            prevValue={formatPercent(prevKpi.cartRate)}
            prevLabel={dynamicPrevLabel}
            color={currKpi.cartRate >= 0.1 ? '#12B76A' : '#F79009'}
            loading={loading}
          />
          <KpiCard
            label="Sepeti Terk Oranı"
            value={formatPercent(currKpi.abandonRate)}
            trend={getTrendNumber(currKpi.abandonRate, prevKpi.abandonRate)}
            prevValue={formatPercent(prevKpi.abandonRate)}
            prevLabel={dynamicPrevLabel}
            inverseTrend={true}
            color={currKpi.abandonRate > 0.7 ? '#D92D20' : currKpi.abandonRate > 0.5 ? '#F79009' : '#12B76A'}
            loading={loading}
          />
          <KpiCard
            label="Genel Dönüşüm Oranı"
            value={formatPercent(currKpi.cvr)}
            trend={getTrendNumber(currKpi.cvr, prevKpi.cvr)}
            prevValue={formatPercent(prevKpi.cvr)}
            prevLabel={dynamicPrevLabel}
            color={currKpi.cvr >= 0.02 ? '#12B76A' : '#F79009'}
            loading={loading}
          />
        </div>
      )}

      {!hiddenWidgets.has('funnel_chart') && (
        <div style={{ marginBottom: 24 }}>
          {!loading && steps.length > 0 && <ReadingGuide text={insightText} />}
          <FunnelChart
            steps={steps}
            maxDropIdx={maxDropIdx}
            loading={loading}
          />
        </div>
      )}

    </PageWrapper>
  );
}
