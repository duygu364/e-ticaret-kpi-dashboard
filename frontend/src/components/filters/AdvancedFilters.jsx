import { useState, useEffect } from 'react';
import { useFilters } from '../../hooks/useFilters';

const inputStyle = {
  padding: '6px 10px',
  background: 'var(--color-bg-card)',
  border: '1px solid var(--color-border)',
  borderRadius: 6,
  color: 'var(--color-text-primary)',
  fontSize: 13,
  fontFamily: 'inherit',
  outline: 'none',
  width: 100,
};

const labelStyle = {
  fontSize: 11,
  color: 'var(--color-text-muted)',
  marginBottom: 4,
  display: 'block',
};

const KEYS = ['revenueMin', 'revenueMax', 'roasMin', 'roasMax', 'ordersMin', 'ordersMax'];

function pick(filters) {
  return Object.fromEntries(KEYS.map(k => [k, filters[k] ?? '']));
}

export default function AdvancedFilters() {
  const { filters, setFilters } = useFilters();
  const [local, setLocal] = useState(() => pick(filters));

  // Dışarıdan reset gelince (Temizle butonu) local state de sıfırlanır
  useEffect(() => {
    const allEmpty = KEYS.every(k => !filters[k]);
    if (allEmpty) setLocal(pick(filters));
  }, [filters.revenueMin, filters.revenueMax, filters.roasMin, filters.roasMax, filters.ordersMin, filters.ordersMax]); // eslint-disable-line react-hooks/exhaustive-deps

  const set = (k, v) => setLocal(prev => ({ ...prev, [k]: v }));

  const isDirty = KEYS.some(k => local[k] !== (filters[k] ?? ''));

  const apply = () => setFilters(local);

  return (
    <div style={{ display: 'flex', gap: 16, alignItems: 'flex-end', flexWrap: 'wrap' }}>
      <div>
        <label style={labelStyle}>Gelir Min (₺)</label>
        <input type="number" min="0" placeholder="0"
          value={local.revenueMin} onChange={e => set('revenueMin', e.target.value)} style={inputStyle} />
      </div>
      <div>
        <label style={labelStyle}>Gelir Max (₺)</label>
        <input type="number" min="0" placeholder="∞"
          value={local.revenueMax} onChange={e => set('revenueMax', e.target.value)} style={inputStyle} />
      </div>
      <div>
        <label style={labelStyle}>ROAS Min</label>
        <input type="number" min="0" step="0.1" placeholder="0"
          value={local.roasMin} onChange={e => set('roasMin', e.target.value)} style={inputStyle} />
      </div>
      <div>
        <label style={labelStyle}>ROAS Max</label>
        <input type="number" min="0" step="0.1" placeholder="∞"
          value={local.roasMax} onChange={e => set('roasMax', e.target.value)} style={inputStyle} />
      </div>
      <div style={{ width: 1, alignSelf: 'stretch', background: 'var(--color-border)', flexShrink: 0 }} />
      <div>
        <label style={labelStyle}>Sipariş Min</label>
        <input type="number" min="0" placeholder="0"
          value={local.ordersMin} onChange={e => set('ordersMin', e.target.value)} style={inputStyle} />
      </div>
      <div>
        <label style={labelStyle}>Sipariş Max</label>
        <input type="number" min="0" placeholder="∞"
          value={local.ordersMax} onChange={e => set('ordersMax', e.target.value)} style={inputStyle} />
      </div>
      <button
        onClick={apply}
        disabled={!isDirty}
        className="btn btn-primary btn-sm"
        style={{ alignSelf: 'flex-end', opacity: isDirty ? 1 : 0.4, cursor: isDirty ? 'pointer' : 'default' }}
      >
        Uygula
      </button>
    </div>
  );
}
