import { useState, useEffect, useRef } from 'react';
import { useFilters } from '../../hooks/useFilters';
import { getDateRange } from '../../services/api';

const MONTHS_TR = ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];

function fmt(d) { return d.toISOString().split('T')[0]; }
function addDays(dateStr, n) {
  const d = new Date(dateStr);
  d.setDate(d.getDate() + n);
  return fmt(d);
}
function displayDate(str) {
  if (!str) return '—';
  const [y, m, day] = str.split('-');
  return `${parseInt(day)} ${MONTHS_TR[parseInt(m) - 1]} ${y.slice(2)}`;
}

function buildPeriods(minDate, maxDate) {
  if (!minDate || !maxDate) return [];
  const max   = new Date(maxDate);
  const year  = max.getUTCFullYear();
  const month = max.getUTCMonth();

  const prevMonthEnd   = fmt(new Date(Date.UTC(year, month, 0)));
  const prevMonthStart = fmt(new Date(Date.UTC(year, month - 1, 1)));
  const qStart         = fmt(new Date(Date.UTC(year, Math.floor(month / 3) * 3, 1)));
  const prevQStart     = fmt(new Date(Date.UTC(year, Math.floor(month / 3) * 3 - 3, 1)));
  const prevQEnd       = fmt(new Date(Date.UTC(year, Math.floor(month / 3) * 3, 0)));

  const clamp = (from) => from < minDate ? minDate : from;

  return [
    { key: '7d',  label: 'Son 7 Gün',   from: clamp(addDays(maxDate, -6)),  to: maxDate },
    { key: '30d', label: 'Son 30 Gün',  from: clamp(addDays(maxDate, -29)), to: maxDate },
    { key: '90d', label: 'Son 90 Gün',  from: clamp(addDays(maxDate, -89)), to: maxDate },
    { key: 'cm',  label: 'Bu Ay',       from: clamp(fmt(new Date(Date.UTC(year, month, 1)))), to: maxDate },
    { key: 'pm',  label: 'Geçen Ay',    from: clamp(prevMonthStart), to: prevMonthEnd },
    { key: 'cq',  label: 'Bu Çeyrek',   from: clamp(qStart),         to: maxDate },
    { key: 'pq',  label: 'Geçen Çeyrek',from: clamp(prevQStart),     to: prevQEnd },
    { key: 'all', label: 'Tüm Dönem',   from: minDate,               to: maxDate },
  ].filter(p => p.from <= p.to)
   .filter((p, i, arr) => arr.findIndex(q => q.from === p.from && q.to === p.to) === i);
}

const CalendarIcon = () => (
  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
    <rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/>
    <line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/>
  </svg>
);
const ChevronIcon = ({ up }) => (
  <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0, opacity: 0.5 }}>
    <polyline points={up ? '18 15 12 9 6 15' : '6 9 12 15 18 9'} />
  </svg>
);

const dateInputStyle = {
  padding: '5px 8px',
  fontSize: 12,
  border: '1px solid var(--color-border)',
  borderRadius: 5,
  background: 'var(--color-bg-page)',
  color: 'var(--color-text-primary)',
  fontFamily: 'inherit',
  outline: 'none',
  cursor: 'pointer',
};

export default function PeriodPicker() {
  const { filters, setFilters } = useFilters();
  const [open,       setOpen]       = useState(false);
  const [showCustom, setShowCustom] = useState(false);
  const [dbRange,    setDbRange]    = useState({ min: null, max: null });
  const [localFrom,  setLocalFrom]  = useState('');
  const [localTo,    setLocalTo]    = useState('');
  const ref = useRef(null);

  /* DB tarih aralığını bir kez çek — sadece aralığı state'e yaz */
  useEffect(() => {
    getDateRange()
      .then(res => {
        const dfRaw = res.data.data.date_from;
        const dtRaw = res.data.data.date_to;
        if (!dfRaw || !dtRaw) return;
        const min = dfRaw.toString().split('T')[0];
        const max = dtRaw.toString().split('T')[0];
        setDbRange({ min, max });
      })
      .catch(() => {});
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  /* dbRange yüklenince filtreyi kontrol et — stale closure yok, current filters okunur */
  useEffect(() => {
    const { min, max } = dbRange;
    if (!min || !max) return;
    if (!filters.dateFrom || !filters.dateTo) {
      setFilters({ dateFrom: min, dateTo: max });
    } else if (filters.dateTo > max || filters.dateFrom < min) {
      // Seçili dönem veri aralığı dışında — son 30 güne sıfırla
      const from30 = addDays(max, -29);
      setFilters({ dateFrom: from30 < min ? min : from30, dateTo: max });
    }
  }, [dbRange.min, dbRange.max]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Özel aralık açılınca mevcut filtre değerlerini local state'e yükle */
  useEffect(() => {
    if (showCustom) {
      setLocalFrom(filters.dateFrom || '');
      setLocalTo(filters.dateTo || '');
    }
  }, [showCustom]); // eslint-disable-line react-hooks/exhaustive-deps

  /* Dışarı tıklayınca kapat */
  useEffect(() => {
    if (!open) return;
    const handler = e => {
      if (ref.current && !ref.current.contains(e.target)) {
        setOpen(false);
        setShowCustom(false);
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [open]);

  const periods    = buildPeriods(dbRange.min, dbRange.max);
  const activePeriod = periods.find(p => p.from === filters.dateFrom && p.to === filters.dateTo);
  const isCustom   = !activePeriod && (filters.dateFrom || filters.dateTo);

  const currentLabel = activePeriod
    ? activePeriod.label
    : isCustom
    ? `${displayDate(filters.dateFrom)} – ${displayDate(filters.dateTo)}`
    : dbRange.max
    ? 'Dönem Seç'
    : '…';

  const applyPeriod = (p) => {
    setFilters({ dateFrom: p.from, dateTo: p.to });
    setOpen(false);
    setShowCustom(false);
  };

  const applyCustom = () => {
    if (localFrom && localTo) {
      setFilters({ dateFrom: localFrom, dateTo: localTo });
      setOpen(false);
      setShowCustom(false);
    }
  };

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      {/* Seçili dönem butonu */}
      <button
        onClick={() => setOpen(v => !v)}
        style={{
          display: 'inline-flex', alignItems: 'center', gap: 6,
          padding: '5px 10px',
          background: open ? 'var(--color-brand-light)' : 'var(--color-bg-card)',
          border: `1px solid ${open ? 'var(--color-brand-border)' : 'var(--color-border)'}`,
          borderRadius: 6,
          color: open ? 'var(--color-brand)' : 'var(--color-text-primary)',
          fontSize: 13, fontWeight: 500,
          fontFamily: 'inherit',
          cursor: 'pointer',
          whiteSpace: 'nowrap',
          transition: 'all 120ms',
          outline: 'none',
        }}
      >
        <CalendarIcon />
        {currentLabel}
        <ChevronIcon up={open} />
      </button>

      {/* Dropdown */}
      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 4px)', left: 0,
          zIndex: 200,
          background: 'var(--color-bg-card)',
          border: '1px solid var(--color-border)',
          borderRadius: 8,
          boxShadow: '0 4px 20px rgba(0,0,0,.12)',
          minWidth: 280,
          overflow: 'hidden',
        }}>
          {/* Hazır dönemler */}
          {periods.map(p => {
            const active = activePeriod?.key === p.key;
            return (
              <button
                key={p.key}
                onClick={() => applyPeriod(p)}
                style={{
                  display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                  width: '100%', padding: '8px 14px',
                  background: active ? 'var(--color-brand-light)' : 'transparent',
                  border: 'none', cursor: 'pointer',
                  fontFamily: 'inherit',
                  borderLeft: `3px solid ${active ? 'var(--color-brand)' : 'transparent'}`,
                  transition: 'background 80ms',
                }}
                onMouseEnter={e => { if (!active) e.currentTarget.style.background = 'var(--color-bg-page)'; }}
                onMouseLeave={e => { if (!active) e.currentTarget.style.background = 'transparent'; }}
              >
                <span style={{ fontSize: 13, fontWeight: active ? 600 : 400, color: active ? 'var(--color-brand)' : 'var(--color-text-primary)' }}>
                  {p.label}
                </span>
                <span style={{ fontSize: 11, color: 'var(--color-text-muted)', marginLeft: 12, whiteSpace: 'nowrap' }}>
                  {displayDate(p.from)} – {displayDate(p.to)}
                </span>
              </button>
            );
          })}

          {/* Ayırıcı */}
          <div style={{ height: 1, background: 'var(--color-border-light)', margin: '2px 0' }} />

          {/* Özel aralık toggle */}
          <button
            onClick={() => setShowCustom(v => !v)}
            style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              width: '100%', padding: '8px 14px',
              background: (isCustom || showCustom) ? 'var(--color-brand-light)' : 'transparent',
              border: 'none', cursor: 'pointer',
              fontFamily: 'inherit',
              borderLeft: `3px solid ${(isCustom || showCustom) ? 'var(--color-brand)' : 'transparent'}`,
            }}
          >
            <span style={{ fontSize: 13, fontWeight: (isCustom || showCustom) ? 600 : 400, color: (isCustom || showCustom) ? 'var(--color-brand)' : 'var(--color-text-primary)' }}>
              Özel Aralık
            </span>
            <ChevronIcon up={showCustom} />
          </button>

          {/* Özel tarih girdileri */}
          {showCustom && (
            <div style={{ padding: '10px 14px 12px', borderTop: '1px solid var(--color-border-light)', background: 'var(--color-bg-page)' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
                <input
                  type="date"
                  value={localFrom}
                  min={dbRange.min}
                  max={localTo || dbRange.max}
                  onChange={e => setLocalFrom(e.target.value)}
                  style={dateInputStyle}
                />
                <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>—</span>
                <input
                  type="date"
                  value={localTo}
                  min={localFrom || dbRange.min}
                  max={dbRange.max}
                  onChange={e => setLocalTo(e.target.value)}
                  style={dateInputStyle}
                />
              </div>
              <button
                onClick={applyCustom}
                className="btn btn-primary btn-sm"
                style={{ width: '100%' }}
              >
                Uygula
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
