import { Doughnut } from 'react-chartjs-2';
import { Chart as ChartJS, ArcElement, Tooltip, Legend } from 'chart.js';
import { useDarkMode } from '../../hooks/useDarkMode';
import { CHART_PALETTE } from '../../utils/channelColors';

ChartJS.register(ArcElement, Tooltip, Legend);

/* Chart.js inline plugin — donut ortasına toplam değer yazar */
const centerTextPlugin = {
  id: 'centerText',
  afterDraw(chart) {
    const text = chart.config?.options?._centerText;
    if (!text) return;
    const { ctx, chartArea: { left, top, width, height } } = chart;
    const cx = left + width / 2;
    const cy = top + height / 2;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const isDarkMode = document.documentElement.classList.contains('dark');
    ctx.fillStyle = isDarkMode ? '#A1A1AA' : '#71717A';
    ctx.font = `600 9px 'Futura PT', Century Gothic, sans-serif`;
    ctx.fillText('TOPLAM', cx, cy - 11);
    ctx.fillStyle = isDarkMode ? '#F4F4F5' : '#221F1F';
    ctx.font = `700 13px 'Futura PT', Century Gothic, sans-serif`;
    ctx.fillText(text, cx, cy + 4);
    ctx.restore();
  },
};
ChartJS.register(centerTextPlugin);


const card = {
  background: 'var(--color-bg-card)',
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--r-lg)',
  padding: '16px 20px',
  boxShadow: 'var(--shadow-sm)',
  minWidth: 0,
  overflow: 'hidden',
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

export default function DonutChart({ title, subtitle, labels = [], values = [], colors, height = 260, onSliceClick, loading, centerText }) {
  const isDark = useDarkMode();
  const legendColor = isDark ? '#A1A1AA' : '#52525E';

  if (loading) return <ChartSkeleton title={title} height={height} />;
  if (!labels.length || !values.length) return <EmptyChart title={title} height={height} />;

  const data = {
    labels,
    datasets: [{
      data: values,
      backgroundColor: colors ?? CHART_PALETTE.slice(0, labels.length),
      borderColor: isDark ? '#1A1A1E' : '#FFFFFF',
      borderWidth: 3,
      hoverOffset: 6,
    }],
  };

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    cutout: '62%',
    _centerText: centerText ?? null,
    plugins: {
      legend: {
        position: 'right',
        labels: {
          font: { family: 'Futura PT, Century Gothic, sans-serif', size: 11 },
          color: legendColor,
          boxWidth: 8,
          padding: 8,
          usePointStyle: true,
          pointStyle: 'circle',
        },
      },
      tooltip: { bodyFont: { family: 'Futura PT, Century Gothic, sans-serif' }, titleFont: { family: 'Futura PT, Century Gothic, sans-serif' } },
    },
    onClick: onSliceClick
      ? (_, elements) => {
          if (elements.length > 0) onSliceClick(labels[elements[0].index]);
        }
      : undefined,
  };

  return (
    <div className="chart-wrap" style={card}>
      {(title || subtitle) && (
        <div style={{ marginBottom: 16 }}>
          {title && <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)' }}>{title}</p>}
          {subtitle && <p style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 2 }}>{subtitle}</p>}
        </div>
      )}
      <div style={{ height }}>
        <Doughnut key={String(isDark) + String(centerText)} data={data} options={options} />
      </div>
    </div>
  );
}
