import { Chart } from 'react-chartjs-2';
import { Chart as ChartJS } from 'chart.js';
import { MatrixController, MatrixElement } from 'chartjs-chart-matrix';
import { useDarkMode } from '../../hooks/useDarkMode';

ChartJS.register(MatrixController, MatrixElement);

const card = {
  background: 'var(--color-bg-card)',
  border: '1px solid var(--color-border)',
  borderRadius: 12,
  padding: '20px 24px',
};

const LEGEND = [
  { label: 'Kritik',   range: '< 20%',   color: '#F04438' },
  { label: 'Düşük',    range: '20–40%',  color: '#FDB022' },
  { label: 'Orta',     range: '40–60%',  color: '#F79009' },
  { label: 'İyi',      range: '60–80%',  color: '#32D583' },
  { label: 'Çok İyi',  range: '≥ 80%',   color: '#12B76A' },
];

function retentionColor(rate) {
  const r = Math.min(1, Math.max(0, rate));
  if (r >= 0.8) return '#12B76A';
  if (r >= 0.6) return '#32D583';
  if (r >= 0.4) return '#F79009';
  if (r >= 0.2) return '#FDB022';
  return '#F04438';
}

function ChartSkeleton({ title, height }) {
  return (
    <div className="chart-wrap" style={card}>
      {title && <div style={{ width: 140, height: 14, borderRadius: 4, background: 'var(--color-border-light)', marginBottom: 16 }} />}
      <div style={{ height, borderRadius: 8, background: 'var(--color-border-light)' }} />
    </div>
  );
}

function EmptyChart({ title, height }) {
  return (
    <div style={{ ...card, display: 'flex', flexDirection: 'column' }}>
      {title && <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 16 }}>{title}</p>}
      <div style={{ height, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <p style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>Veri bulunamadı</p>
      </div>
    </div>
  );
}

// points: [{ cohort_month, offset_month, retention_rate, active_customers, revenue }]
export default function HeatmapChart({ title, points = [], height = 300, loading }) {
  const isDark = useDarkMode();
  const tickColor = isDark ? '#5C5C6A' : '#98A2B3';

  if (loading) return <ChartSkeleton title={title} height={height} />;
  if (!points.length) return <EmptyChart title={title} height={height} />;

  const cohorts = [...new Set(points.map(p => p.cohort_month))].sort();
  const offsets = [...new Set(points.map(p => p.offset_month))].sort((a, b) => a - b);

  const matrixData = points.map(p => ({
    x: `Ay +${p.offset_month}`,
    y: p.cohort_month,
    v: Math.min(1, Number(p.retention_rate) || 0),
    raw: p,
  }));

  const data = {
    datasets: [{
      label: 'Retention',
      data: matrixData,
      backgroundColor: (ctx) => {
        const v = ctx.dataset.data[ctx.dataIndex]?.v ?? 0;
        return retentionColor(v);
      },
      borderColor: 'var(--color-bg-card)',
      borderWidth: 2,
      width:  ({ chart }) => (chart.chartArea?.width  ?? 400) / (offsets.length + 1) - 2,
      height: ({ chart }) => (chart.chartArea?.height ?? 200) / (cohorts.length + 1) - 2,
    }],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { display: false },
      tooltip: {
        bodyFont:  { family: 'Futura PT, Century Gothic, sans-serif' },
        titleFont: { family: 'Futura PT, Century Gothic, sans-serif' },
        callbacks: {
          title: (items) => {
            const d = items[0]?.dataset?.data[items[0]?.dataIndex]?.raw;
            return d ? `${d.cohort_month} — Ay +${d.offset_month}` : '';
          },
          label: (ctx) => {
            const d = ctx.dataset.data[ctx.dataIndex]?.raw;
            if (!d) return '';
            const rate = Number(d.retention_rate);
            const rev  = Number(d.revenue);
            return [
              `Retention: ${(rate * 100).toFixed(1)}%`,
              `Aktif müşteri: ${d.active_customers}`,
              rev > 0 ? `Gelir: ₺${Math.round(rev).toLocaleString('tr-TR')}` : null,
            ].filter(Boolean);
          },
        },
      },
    },
    scales: {
      x: {
        type: 'category',
        labels: offsets.map(o => `Ay +${o}`),
        grid: { display: false },
        ticks: { color: tickColor, font: { size: 11, family: 'Futura PT, Century Gothic, sans-serif' } },
      },
      y: {
        type: 'category',
        labels: cohorts,
        offset: true,
        grid: { display: false },
        ticks: { color: tickColor, font: { size: 11, family: 'Futura PT, Century Gothic, sans-serif' } },
      },
    },
  };

  return (
    <div className="chart-wrap" style={card}>
      {/* Başlık + legend yan yana */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
        {title && (
          <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)', margin: 0 }}>{title}</p>
        )}
        {/* Renk skalası */}
        <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          {LEGEND.map(l => (
            <div key={l.label} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
              <span style={{
                width: 10, height: 10, borderRadius: 2,
                background: l.color, display: 'inline-block', flexShrink: 0,
              }} />
              <span style={{ fontSize: 10.5, color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
                {l.label} <span style={{ opacity: 0.6 }}>({l.range})</span>
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Grafik */}
      <div style={{ height, position: 'relative' }}>
        <div style={{
          position: 'absolute', inset: 0,
          cursor: 'crosshair',
          title: 'Hücrenin üzerine gelin',
        }}>
          <Chart key={String(isDark)} type="matrix" data={data} options={options} />
        </div>
      </div>

      {/* Alt bilgi */}
      <p style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 10, textAlign: 'right' }}>
        Hücrenin üzerine gelerek detay görebilirsiniz
      </p>
    </div>
  );
}
