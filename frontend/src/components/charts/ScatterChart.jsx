import { Scatter } from 'react-chartjs-2';
import {
  Chart as ChartJS, LinearScale, PointElement,
  Tooltip, Legend, LineElement,
} from 'chart.js';
import { useDarkMode } from '../../hooks/useDarkMode';

ChartJS.register(LinearScale, PointElement, LineElement, Tooltip, Legend);

const COLORS = ['#2E90FA', '#12B76A', '#F79009', '#7A5AF8', '#221F1F', '#EE3423'];

const card = {
  background: 'var(--color-bg-card)',
  border: '1px solid var(--color-border)',
  borderRadius: 12,
  padding: '20px 24px',
};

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

// points: [{ x, y, r?, label, meta? }]  — r opsiyonel, baloncuk boyutu (normalize edilir)
// datasets: [{ label, points, color }]
// referenceY: sayı → o Y değerinde yatay kesikli çizgi
// referenceLabel: string → referans çizgisi etiketi
export default function ScatterChart({
  title, subtitle, datasets = [],
  xLabel = 'X', yLabel = 'Y',
  height = 300, loading,
  referenceY, referenceLabel,
  xFormatter, yFormatter,
  onPointClick,
}) {
  const isDark = useDarkMode();

  const tickColor   = isDark ? '#5C5C6A' : '#98A2B3';
  const gridColor   = isDark ? '#222228' : '#F2F4F7';
  const legendColor = isDark ? '#9A9AA8' : '#667085';

  if (loading) return <ChartSkeleton title={title} height={height} />;
  if (!datasets.length || !datasets.some(d => d.points?.length)) return <EmptyChart title={title} height={height} />;

  // Baloncuk boyutunu normalize et: r alanı varsa min 5 max 22 arasında ölçekle
  function normalizeR(points) {
    const rs = points.map(p => Number(p.r) || 0).filter(v => v > 0);
    if (!rs.length) return points.map(() => 6);
    const minR = Math.min(...rs), maxR = Math.max(...rs);
    const range = maxR - minR || 1;
    return points.map(p => {
      const r = Number(p.r) || 0;
      if (!r) return 6;
      return Math.round(5 + ((r - minR) / range) * 17);
    });
  }

  const chartDatasets = datasets.map((ds, i) => {
    const color = ds.color ?? COLORS[i % COLORS.length];
    const radii = normalizeR(ds.points);
    return {
      label: ds.label,
      data: ds.points.map(p => ({ x: p.x, y: p.y })),
      backgroundColor: `${color}BB`,
      borderColor: `${color}EE`,
      borderWidth: 1,
      pointRadius: radii,
      pointHoverRadius: radii.map(r => r + 3),
    };
  });

  // Referans çizgisi anotasyon (plugin olmadan — sahte dataset)
  if (referenceY != null) {
    const allX = datasets.flatMap(ds => ds.points.map(p => p.x));
    const minX = Math.min(...allX) * 0.9;
    const maxX = Math.max(...allX) * 1.1;
    chartDatasets.push({
      label: referenceLabel ?? `${referenceY}x`,
      data: [{ x: minX, y: referenceY }, { x: maxX, y: referenceY }],
      type: 'line',
      borderColor: '#12B76A',
      borderWidth: 1.5,
      borderDash: [6, 4],
      pointRadius: 0,
      backgroundColor: 'transparent',
      fill: false,
    });
  }

  const data = { datasets: chartDatasets };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    onClick: (_event, elements) => {
      if (!onPointClick || !elements.length) return;
      const el = elements[0];
      const ds = datasets[el.datasetIndex];
      if (!ds) return;
      const point = ds.points[el.index];
      if (point) onPointClick(point);
    },
    plugins: {
      legend: {
        display: datasets.length > 1,
        position: 'top',
        labels: { font: { family: 'Futura PT, Century Gothic, sans-serif', size: 12 }, color: legendColor, boxWidth: 12 },
      },
      tooltip: {
        bodyFont: { family: 'Futura PT, Century Gothic, sans-serif' },
        titleFont: { family: 'Futura PT, Century Gothic, sans-serif' },
        callbacks: {
          title: (items) => {
            const item = items[0];
            const ds = datasets[item?.datasetIndex];
            const point = ds?.points?.[item?.dataIndex];
            return point?.label ?? '';
          },
          label: (ctx) => {
            const ds = datasets[ctx.datasetIndex];
            const point = ds?.points?.[ctx.dataIndex];
            if (!point) return '';
            const lines = [];
            lines.push(`${xLabel}: ${xFormatter ? xFormatter(ctx.parsed.x) : ctx.parsed.x.toFixed(2)}`);
            lines.push(`${yLabel}: ${yFormatter ? yFormatter(ctx.parsed.y) : ctx.parsed.y.toFixed(2)}`);
            if (point.meta) lines.push(...Object.entries(point.meta).map(([k, v]) => `${k}: ${v}`));
            return lines;
          },
        },
      },
    },
    scales: {
      x: {
        title: { display: true, text: xLabel, color: tickColor, font: { size: 11, family: 'Futura PT, Century Gothic, sans-serif' } },
        grid: { color: gridColor },
        ticks: { color: tickColor, font: { size: 11, family: 'Futura PT, Century Gothic, sans-serif' }, callback: xFormatter ?? undefined },
      },
      y: {
        title: { display: true, text: yLabel, color: tickColor, font: { size: 11, family: 'Futura PT, Century Gothic, sans-serif' } },
        grid: { color: gridColor },
        ticks: { color: tickColor, font: { size: 11, family: 'Futura PT, Century Gothic, sans-serif' }, callback: yFormatter ?? undefined },
      },
    },
  };

  return (
    <div className="chart-wrap" style={card}>
      {(title || subtitle) && (
        <div style={{ marginBottom: 14 }}>
          {title && <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)' }}>{title}</p>}
          {subtitle && <p style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 2 }}>{subtitle}</p>}
        </div>
      )}
      <div style={{ height }}>
        <Scatter key={String(isDark)} data={data} options={options} />
      </div>
    </div>
  );
}
