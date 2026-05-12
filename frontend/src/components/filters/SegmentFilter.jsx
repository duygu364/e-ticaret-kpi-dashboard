import { useState, useRef, useEffect } from 'react';
import { useFilters } from '../../hooks/useFilters';
import { getSegments } from '../../services/api';

const ChevronIcon = ({ up }) => (
  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, opacity: 0.5 }}>
    <polyline points={up ? '18 15 12 9 6 15' : '6 9 12 15 18 9'} />
  </svg>
);

function parseRules(raw) {
  if (!raw) return {};
  return typeof raw === 'string' ? JSON.parse(raw) : raw;
}

export default function SegmentFilter() {
  const { filters, setFilters } = useFilters();
  const [segments, setSegments] = useState([]);
  const [open, setOpen]         = useState(false);
  const [search, setSearch]     = useState('');
  const ref      = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    getSegments()
      .then(r => setSegments(r.data.data?.segments ?? []))
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!open) return;
    const onMouseDown = (e) => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
        setSearch('');
      }
    };
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const filtered = search.trim()
    ? segments.filter(s => s.name.toLowerCase().includes(search.toLowerCase()))
    : segments;

  const select = (segment) => {
    if (!segment) {
      setFilters({ segmentId: '', segmentName: '', channel: '', campaign: '', city: '' });
    } else {
      const rules = parseRules(segment.rules);
      setFilters({
        segmentId:   String(segment.id),
        segmentName: segment.name,
        channel:     rules.channel  || '',
        campaign:    rules.campaign || '',
        city:        rules.city     || '',
      });
    }
    setOpen(false);
    setSearch('');
  };

  const isActive = !!filters.segmentId;

  return (
    <div ref={ref} style={{ position: 'relative', minWidth: 170 }}>
      <button
        onClick={() => setOpen(v => !v)}
        style={{
          width: '100%',
          padding: '6px 10px',
          background: 'var(--color-bg-card)',
          border: `1px solid ${open ? 'var(--color-brand)' : 'var(--color-border)'}`,
          borderRadius: 6,
          color: isActive ? 'var(--color-text-primary)' : 'var(--color-text-muted)',
          fontSize: 13,
          fontFamily: 'inherit',
          cursor: 'pointer',
          textAlign: 'left',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 6,
          transition: 'border-color 120ms',
          outline: 'none',
        }}
      >
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', flex: 1 }}>
          {filters.segmentName || 'Tüm Segmentler'}
        </span>
        <ChevronIcon up={open} />
      </button>

      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 4px)', left: 0,
          minWidth: '100%', width: 'max-content', maxWidth: 300,
          zIndex: 200,
          background: 'var(--color-bg-card)',
          border: '1px solid var(--color-border)',
          borderRadius: 8,
          boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
          overflow: 'hidden',
        }}>
          <div style={{ padding: '8px 8px 4px', borderBottom: '1px solid var(--color-border-light)' }}>
            <input
              ref={inputRef}
              type="text"
              placeholder="Segment ara…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Escape') { setOpen(false); setSearch(''); }
                if (e.key === 'Enter' && filtered.length === 1) select(filtered[0]);
              }}
              style={{
                width: '100%', padding: '5px 9px', fontSize: 12,
                border: '1px solid var(--color-border)', borderRadius: 5,
                background: 'var(--color-bg-page)', color: 'var(--color-text-primary)',
                outline: 'none', fontFamily: 'inherit', boxSizing: 'border-box',
              }}
            />
          </div>

          <div style={{ maxHeight: 240, overflowY: 'auto' }}>
            <button onClick={() => select(null)} style={optStyle(!isActive)}>
              <span>Tüm Segmentler</span>
            </button>

            {segments.length === 0 ? (
              <div style={{ padding: '10px 12px', fontSize: 12, color: 'var(--color-text-muted)', textAlign: 'center' }}>
                Henüz segment yok
              </div>
            ) : filtered.length === 0 ? (
              <div style={{ padding: '10px 12px', fontSize: 12, color: 'var(--color-text-muted)', textAlign: 'center' }}>
                Sonuç bulunamadı
              </div>
            ) : (
              filtered.map(s => {
                const rules = parseRules(s.rules);
                const tags  = Object.entries(rules).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`);
                const active = String(s.id) === filters.segmentId;
                return (
                  <button key={s.id} onClick={() => select(s)} style={optStyle(active)}>
                    <span style={{ display: 'block', fontWeight: active ? 600 : 400 }}>{s.name}</span>
                    {tags.length > 0 && (
                      <span style={{ display: 'block', fontSize: 11, color: active ? 'var(--color-brand)' : 'var(--color-text-muted)', marginTop: 2, opacity: 0.85 }}>
                        {tags.join(' · ')}
                      </span>
                    )}
                  </button>
                );
              })
            )}
          </div>

          {search && filtered.length > 0 && (
            <div style={{ padding: '4px 12px 6px', fontSize: 11, color: 'var(--color-text-muted)', borderTop: '1px solid var(--color-border-light)' }}>
              {filtered.length} sonuç
            </div>
          )}
        </div>
      )}
    </div>
  );
}

function optStyle(active) {
  return {
    display: 'block',
    width: '100%',
    padding: '7px 12px',
    fontSize: 13,
    textAlign: 'left',
    background: active ? 'var(--color-brand-light)' : 'transparent',
    color: active ? 'var(--color-brand)' : 'var(--color-text-primary)',
    border: 'none',
    cursor: 'pointer',
    fontFamily: 'inherit',
    whiteSpace: 'nowrap',
    transition: 'background 80ms',
  };
}
