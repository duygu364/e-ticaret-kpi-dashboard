import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  PointElement, LineElement, Tooltip, Legend, Filler,
} from 'chart.js';
import { useDarkMode } from '../../hooks/useDarkMode';

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler);

const COLORS = ['#2E90FA', '#12B76A', '#F79009', '#7A5AF8', '#221F1F', '#EE3423'];

const card = {
  background: 'var(--color-bg-card)',
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--r-lg)',
  padding: '16px 20px',
  boxShadow: 'var(--shadow-sm)',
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

/* Özel legend + footer satırı */
function ChartFooter({ datasets, footer, isDark }) {
  const hasSeries = datasets.length > 1;
  if (!hasSeries && !footer) return null;

  return (
    <div style={{
      display: 'flex', alignItems: 'center', gap: 16,
      paddingTop: 10,
      borderTop: `1px solid ${isDark ? '#2A2A30' : '#F4F4F5'}`,
      marginTop: 8,
      flexWrap: 'wrap',
    }}>
      {hasSeries && datasets.map((ds, i) => {
        const color = ds.color ?? COLORS[i % COLORS.length];
        const dashed = ds.borderDash && ds.borderDash.length > 0;
        return (
          <div key={i} style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
            <svg width="18" height="10" viewBox="0 0 18 10">
              {dashed
                ? <line x1="0" y1="5" x2="18" y2="5" stroke={color} strokeWidth="2" strokeDasharray="4 3" />
                : <line x1="0" y1="5" x2="18" y2="5" stroke={color} strokeWidth="2.5" />
              }
            </svg>
            <span style={{ fontSize: 11, color: isDark ? '#A1A1AA' : '#52525E' }}>{ds.label}</span>
          </div>
        );
      })}
      {footer && (
        <span style={{ marginLeft: 'auto', fontSize: 11, color: isDark ? '#A1A1AA' : '#667085' }}>
          {footer}
        </span>
      )}
    </div>
  );
}

export default function LineChart({
  title, subtitle,
  datasets = [], labels = [],
  height = 280, loading,
  actions, footer,
  yTickFormatter,
  dualY = false,
  y2Formatter,
}) {
  const isDark = useDarkMode();

  const tickColor   = isDark ? '#52525E' : '#A1A1AA';
  const gridColor   = isDark ? '#2A2A30' : '#F4F4F5';

  if (loading) return <ChartSkeleton title={title} height={height} />;
  if (!datasets.length || !labels.length) return <EmptyChart title={title} height={height} />;

  const data = {
    labels,
    datasets: datasets.map((ds, i) => ({
      label: ds.label,
      data: ds.data,
      borderColor: ds.color ?? COLORS[i % COLORS.length],
      backgroundColor: ds.fill ? `${ds.color ?? COLORS[i % COLORS.length]}18` : 'transparent',
      borderWidth: ds.borderWidth ?? 2,
      borderDash: ds.borderDash ?? [],
      pointRadius: 0,
      pointHoverRadius: 4,
      fill: ds.fill ?? false,
      tension: 0.35,
      yAxisID: dualY ? (i === 0 ? 'y' : 'y1') : 'y',
    })),
  };

  const scales = {
    x: {
      grid: { display: false },
      ticks: { color: tickColor, font: { size: 11, family: 'Futura PT, Century Gothic, sans-serif' }, maxTicksLimit: 10 },
    },
    y: {
      position: 'left',
      grid: { color: gridColor, drawBorder: false },
      ticks: {
        color: tickColor,
        font: { size: 11, family: 'Futura PT, Century Gothic, sans-serif' },
        callback: yTickFormatter ?? undefined,
      },
    },
  };

  if (dualY) {
    scales.y1 = {
      position: 'right',
      grid: { display: false },
      ticks: {
        color: tickColor,
        font: { size: 11, family: 'Futura PT, Century Gothic, sans-serif' },
        callback: y2Formatter ?? undefined,
      },
    };
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        bodyFont:  { family: 'Futura PT, Century Gothic, sans-serif' },
        titleFont: { family: 'Futura PT, Century Gothic, sans-serif' },
        callbacks: dualY ? {
          label: ctx => {
            const ds = datasets[ctx.datasetIndex];
            const fmt = ctx.datasetIndex === 0 ? (yTickFormatter ?? (v => v)) : (y2Formatter ?? (v => v));
            return ` ${ds?.label}: ${fmt(ctx.parsed.y)}`;
          },
        } : yTickFormatter ? { label: ctx => ` ${yTickFormatter(ctx.parsed.y)}` } : undefined,
      },
    },
    scales,
  };

  return (
    <div className="chart-wrap" style={card}>
      {(title || actions) && (
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 12 }}>
          <div>
            {title && <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)' }}>{title}</p>}
            {subtitle && <p style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 2 }}>{subtitle}</p>}
          </div>
          {actions && <div style={{ flexShrink: 0 }}>{actions}</div>}
        </div>
      )}
      <div style={{ height }}>
        <Line key={String(isDark)} data={data} options={options} />
      </div>
      <ChartFooter datasets={datasets} footer={footer} isDark={isDark} />
    </div>
  );
}
