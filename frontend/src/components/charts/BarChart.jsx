import { Bar } from 'react-chartjs-2';
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  BarElement, Tooltip, Legend,
} from 'chart.js';
import { useDarkMode } from '../../hooks/useDarkMode';

ChartJS.register(CategoryScale, LinearScale, BarElement, Tooltip, Legend);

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

export default function BarChart({ title, subtitle, labels = [], datasets = [], height = 280, horizontal = false, loading, onBarClick, tooltipLabels }) {
  const isDark = useDarkMode();

  const tickColor  = isDark ? '#5C5C6A' : '#98A2B3';
  const gridColor  = isDark ? '#222228' : '#F2F4F7';
  const legendColor = isDark ? '#9A9AA8' : '#667085';

  if (loading) return <ChartSkeleton title={title} height={height} />;
  if (!labels.length || !datasets.length) return <EmptyChart title={title} height={height} />;

  const data = {
    labels,
    datasets: datasets.map((ds, i) => ({
      label: ds.label,
      data: ds.data,
      backgroundColor: ds.colors ?? ds.color ?? COLORS[i % COLORS.length],
      borderRadius: 4,
      borderSkipped: false,
    })),
  };

  const handleClick = onBarClick
    ? (_event, elements, chart) => {
        if (!elements.length) return;
        const idx = elements[0].index;
        onBarClick(chart.data.labels[idx]);
      }
    : undefined;

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    indexAxis: horizontal ? 'y' : 'x',
    onClick: handleClick,
    plugins: {
      legend: {
        display: datasets.length > 1,
        position: 'top',
        labels: { font: { family: 'Futura PT, Century Gothic, sans-serif', size: 12 }, color: legendColor, boxWidth: 12 },
      },
      tooltip: {
        bodyFont: { family: 'Futura PT, Century Gothic, sans-serif' },
        titleFont: { family: 'Futura PT, Century Gothic, sans-serif' },
        callbacks: tooltipLabels ? {
          title: (items) => tooltipLabels[items[0].dataIndex] ?? items[0].label,
        } : undefined,
      },
    },
    scales: {
      x: {
        grid: { display: horizontal, color: gridColor },
        ticks: { color: tickColor, font: { size: 11, family: 'Futura PT, Century Gothic, sans-serif' }, maxRotation: horizontal ? 0 : 35 },
      },
      y: {
        grid: { color: gridColor, drawBorder: false },
        ticks: { color: tickColor, font: { size: 11, family: 'Futura PT, Century Gothic, sans-serif' } },
      },
    },
  };

  return (
    <div className="chart-wrap" style={card}>
      {(title || subtitle) && (
        <div style={{ marginBottom: 16 }}>
          {title && <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)' }}>{title}</p>}
          {subtitle && <p style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 2 }}>{subtitle}</p>}
        </div>
      )}
      <div style={{ height, cursor: onBarClick ? 'pointer' : 'default' }}>
        <Bar key={String(isDark)} data={data} options={options} />
      </div>
    </div>
  );
}
