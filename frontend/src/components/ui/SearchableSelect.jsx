import { useState, useRef, useEffect } from 'react';

const ChevronIcon = ({ up }) => (
  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, opacity: 0.5 }}>
    <polyline points={up ? '18 15 12 9 6 15' : '6 9 12 15 18 9'} />
  </svg>
);

export default function SearchableSelect({
  value,
  onChange,
  options,
  placeholder = 'Tümü',
  allLabel = 'Tümü',
  minWidth = 160,
}) {
  const [open, setOpen]     = useState(false);
  const [search, setSearch] = useState('');
  const ref                 = useRef(null);
  const inputRef            = useRef(null);

  const filtered = search.trim()
    ? options.filter(o => o.toLowerCase().includes(search.toLowerCase()))
    : options;

  useEffect(() => {
    if (!open) return;
    function onMouseDown(e) {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
        setSearch('');
      }
    }
    document.addEventListener('mousedown', onMouseDown);
    return () => document.removeEventListener('mousedown', onMouseDown);
  }, [open]);

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  const select = (val) => {
    onChange(val);
    setOpen(false);
    setSearch('');
  };

  return (
    <div ref={ref} style={{ position: 'relative', minWidth }}>
      <button
        onClick={() => setOpen(v => !v)}
        style={{
          width: '100%',
          padding: '6px 10px',
          background: 'var(--color-bg-card)',
          border: `1px solid ${open ? 'var(--color-brand)' : 'var(--color-border)'}`,
          borderRadius: 6,
          color: value ? 'var(--color-text-primary)' : 'var(--color-text-muted)',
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
          {value || placeholder}
        </span>
        <ChevronIcon up={open} />
      </button>

      {open && (
        <div style={{
          position: 'absolute',
          top: 'calc(100% + 4px)',
          left: 0,
          minWidth: '100%',
          width: 'max-content',
          maxWidth: 340,
          zIndex: 200,
          background: 'var(--color-bg-card)',
          border: '1px solid var(--color-border)',
          borderRadius: 8,
          boxShadow: '0 4px 16px rgba(0,0,0,0.12)',
          overflow: 'hidden',
        }}>
          {/* Arama kutusu */}
          <div style={{ padding: '8px 8px 4px', borderBottom: '1px solid var(--color-border-light)' }}>
            <input
              ref={inputRef}
              type="text"
              placeholder="Ara…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              onKeyDown={e => {
                if (e.key === 'Escape') { setOpen(false); setSearch(''); }
                if (e.key === 'Enter' && filtered.length === 1) select(filtered[0]);
              }}
              style={{
                width: '100%',
                padding: '5px 9px',
                fontSize: 12,
                border: '1px solid var(--color-border)',
                borderRadius: 5,
                background: 'var(--color-bg-page)',
                color: 'var(--color-text-primary)',
                outline: 'none',
                fontFamily: 'inherit',
                boxSizing: 'border-box',
              }}
            />
          </div>

          {/* Seçenekler listesi */}
          <div style={{ maxHeight: 220, overflowY: 'auto' }}>
            <button onClick={() => select('')} style={optStyle(!value)}>
              {allLabel}
            </button>

            {filtered.length === 0 ? (
              <div style={{ padding: '10px 12px', fontSize: 12, color: 'var(--color-text-muted)', textAlign: 'center' }}>
                Sonuç bulunamadı
              </div>
            ) : (
              filtered.map(opt => (
                <button key={opt} onClick={() => select(opt)} style={optStyle(opt === value)}>
                  {opt}
                </button>
              ))
            )}
          </div>

          {/* Sonuç sayısı */}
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
    fontWeight: active ? 600 : 400,
    whiteSpace: 'nowrap',
    transition: 'background 80ms',
  };
}
