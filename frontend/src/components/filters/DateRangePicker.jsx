import { useFilters } from '../../hooks/useFilters';

const inputStyle = {
  padding: '5px 9px',
  background: 'var(--color-bg-card)',
  border: '1px solid var(--color-border)',
  borderRadius: 6,
  color: 'var(--color-text-primary)',
  fontSize: 13,
  fontFamily: 'inherit',
  outline: 'none',
  cursor: 'pointer',
};

function toStr(d) { return d.toISOString().split('T')[0]; }
function daysAgo(n) { const d = new Date(); d.setDate(d.getDate() - n); return toStr(d); }
function todayStr() { return toStr(new Date()); }
function monthStart() { const d = new Date(); d.setDate(1); return toStr(d); }

const PRESETS = [
  { label: '7G',   from: () => daysAgo(7),   to: todayStr },
  { label: '30G',  from: () => daysAgo(30),  to: todayStr },
  { label: '90G',  from: () => daysAgo(90),  to: todayStr },
  { label: 'Ay',   from: monthStart,          to: todayStr },
];

export default function DateRangePicker() {
  const { filters, setFilters } = useFilters();

  const activePreset = PRESETS.findIndex(p =>
    filters.dateFrom === p.from() && filters.dateTo === p.to()
  );

  const applyPreset = (p) => {
    setFilters({ dateFrom: p.from(), dateTo: p.to() });
  };

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
      {/* Preset butonları */}
      <div style={{ display: 'flex', gap: 3 }}>
        {PRESETS.map((p, i) => (
          <button
            key={p.label}
            onClick={() => applyPreset(p)}
            style={{
              padding: '3px 8px',
              fontSize: 11,
              fontWeight: 600,
              fontFamily: 'inherit',
              border: '1px solid var(--color-border)',
              borderRadius: 4,
              cursor: 'pointer',
              background: activePreset === i ? 'var(--color-brand)' : 'transparent',
              color:  activePreset === i ? '#fff' : 'var(--color-text-muted)',
              transition: 'background 120ms, color 120ms',
              lineHeight: 1.6,
            }}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Ayırıcı */}
      <div style={{ width: 1, height: 16, background: 'var(--color-border)', flexShrink: 0 }} />

      {/* Manuel tarih girdileri */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 5 }}>
        <input
          type="date"
          value={filters.dateFrom}
          max={filters.dateTo}
          onChange={(e) => setFilters({ dateFrom: e.target.value })}
          style={inputStyle}
        />
        <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>—</span>
        <input
          type="date"
          value={filters.dateTo}
          min={filters.dateFrom}
          onChange={(e) => setFilters({ dateTo: e.target.value })}
          style={inputStyle}
        />
      </div>
    </div>
  );
}
