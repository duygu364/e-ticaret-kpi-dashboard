import { useState } from 'react';
import { useFilters } from '../../hooks/useFilters';
import PeriodPicker from './PeriodPicker';
import ChannelFilter from './ChannelFilter';
import CampaignFilter from './CampaignFilter';
import DeviceFilter from './DeviceFilter';
import CityFilter from './CityFilter';
import SegmentFilter from './SegmentFilter';
import AdvancedFilters from './AdvancedFilters';

function hasActiveAdvanced(filters) {
  return filters.revenueMin || filters.revenueMax || filters.roasMin || filters.roasMax || filters.ordersMin || filters.ordersMax;
}

const FilterIcon = () => (
  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/>
  </svg>
);

const CloseIcon = () => (
  <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
    <line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/>
  </svg>
);

export default function FilterPanel({ show = ['date', 'channel', 'campaign', 'device', 'city', 'advanced', 'segment'] }) {
  const { filters, setFilter, setFilters, resetFilters } = useFilters();
  const [open, setOpen] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);

  // Segment aktifken channel/campaign/city chip'leri gizlenir; tek "Segment: X" chip'i gösterilir
  const segmentChip = filters.segmentName
    ? {
        key: 'segment',
        label: `Segment: ${filters.segmentName}`,
        onRemove: () => setFilters({ segmentId: '', segmentName: '', channel: '', campaign: '', city: '' }),
      }
    : null;

  const activeChips = segmentChip
    ? [
        segmentChip,
        show.includes('device') && filters.device && { key: 'device', label: filters.device, onRemove: () => setFilter('device', '') },
      ].filter(Boolean)
    : [
        show.includes('channel') && filters.channel  && { key: 'channel',  label: filters.channel,  onRemove: () => setFilter('channel', '') },
        show.includes('campaign') && filters.campaign && { key: 'campaign', label: filters.campaign, onRemove: () => setFilter('campaign', '') },
        show.includes('device') && filters.device   && { key: 'device',   label: filters.device,   onRemove: () => setFilter('device', '') },
        show.includes('city') && filters.city     && { key: 'city',     label: filters.city,     onRemove: () => setFilter('city', '') },
      ].filter(Boolean);

  const advancedCount = [filters.revenueMin, filters.revenueMax, filters.roasMin, filters.roasMax, filters.ordersMin, filters.ordersMax].filter(Boolean).length;
  const hasAny = activeChips.length > 0 || hasActiveAdvanced(filters);

  return (
    <div>
      {/* ── Filtre çubuğu ── */}
      <div style={{
        display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap',
        background: 'var(--color-bg-card)',
        border: `1px solid ${open ? 'var(--color-brand-border)' : 'var(--color-border)'}`,
        borderRadius: open ? '10px 10px 0 0' : 'var(--r-lg)',
        padding: '8px 14px',
        boxShadow: 'var(--shadow-sm)',
        transition: 'border-color 120ms, border-radius 120ms',
      }}>

        {/* Dönem seçici */}
        {show.includes('date') && <PeriodPicker />}

        {/* Separator */}
        {activeChips.length > 0 && (
          <div style={{ width: 1, height: 18, background: 'var(--color-border)', flexShrink: 0 }} />
        )}

        {/* Aktif filtre chip'leri */}
        {activeChips.map(c => {
          const isSegment = c.key === 'segment';
          return (
            <span
              key={c.key}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 4,
                fontSize: 12, fontWeight: 600,
                padding: '3px 8px 3px 10px',
                borderRadius: 'var(--r-full)',
                background: isSegment ? '#EEF4FF' : 'var(--color-brand-light)',
                color: isSegment ? '#3538CD' : 'var(--color-brand)',
                border: `1px solid ${isSegment ? '#C7D7FD' : 'var(--color-brand-border)'}`,
              }}
            >
              {c.label}
              <button
                onClick={c.onRemove}
                style={{
                  background: 'none', border: 'none', cursor: 'pointer',
                  padding: '0 2px', lineHeight: 1,
                  color: isSegment ? '#3538CD' : 'var(--color-brand)',
                  fontSize: 14, opacity: 0.7,
                }}
              >×</button>
            </span>
          );
        })}

        {/* Filtre ekle butonu */}
        <button
          onClick={() => setOpen(v => !v)}
          style={{
            display: 'inline-flex', alignItems: 'center', gap: 5,
            height: 28, padding: '0 10px',
            fontSize: 12, fontWeight: 500,
            background: open ? 'var(--color-brand-light)' : 'transparent',
            color: open ? 'var(--color-brand)' : 'var(--color-text-muted)',
            border: `1px ${open ? 'solid' : 'dashed'} ${open ? 'var(--color-brand-border)' : 'var(--color-border)'}`,
            borderRadius: 'var(--r-full)',
            cursor: 'pointer',
            transition: 'all 120ms',
          }}
        >
          <FilterIcon />
          {open ? 'Filtreler Açık' : 'Filtre Ekle'}
          {activeChips.length > 0 && !open && (
            <span style={{
              display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
              width: 16, height: 16, borderRadius: '50%',
              background: 'var(--color-brand)', color: '#fff',
              fontSize: 10, fontWeight: 700, marginLeft: 2,
            }}>{activeChips.length}</span>
          )}
        </button>

        {/* Sağ taraf */}
        <div style={{ flex: 1 }} />

        {hasAny && (
          <button className="btn btn-ghost btn-sm" onClick={resetFilters}>
            Temizle
          </button>
        )}
        {open && (
          <button
            className="btn btn-ghost btn-sm"
            onClick={() => setOpen(false)}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 4 }}
          >
            <CloseIcon /> Kapat
          </button>
        )}
      </div>

      {/* ── Inline genişleyen panel (position: absolute değil — KPI kartları gizlemez) ── */}
      {open && (
        <div style={{
          background: 'var(--color-bg-card)',
          border: '1px solid var(--color-brand-border)',
          borderTop: 'none',
          borderRadius: '0 0 10px 10px',
          padding: '14px 16px',
          boxShadow: 'var(--shadow-md)',
        }}>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', alignItems: 'center' }}>
            {show.includes('segment') && <SegmentFilter />}
            {show.includes('segment') && <div style={{ width: 1, height: 28, background: 'var(--color-border)', flexShrink: 0 }} />}
            {show.includes('channel') && <ChannelFilter />}
            {show.includes('campaign') && <CampaignFilter />}
            {show.includes('device') && <DeviceFilter />}
            {show.includes('city') && <CityFilter />}
            {show.includes('advanced') && (
              <button
              onClick={() => setShowAdvanced(s => !s)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                height: 36, padding: '0 12px',
                fontSize: 13, fontWeight: 500,
                background: showAdvanced ? 'var(--color-brand-light)' : 'var(--color-bg-page)',
                color: showAdvanced ? 'var(--color-brand)' : 'var(--color-text-secondary)',
                border: `1px solid ${showAdvanced ? 'var(--color-brand-border)' : 'var(--color-border)'}`,
                borderRadius: 'var(--r-md)',
                cursor: 'pointer',
                fontFamily: 'inherit',
              }}
            >
              Gelişmiş
              {advancedCount > 0 && (
                <span style={{
                  display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
                  width: 16, height: 16, borderRadius: '50%',
                  background: 'var(--color-brand)', color: '#fff',
                  fontSize: 10, fontWeight: 700,
                }}>{advancedCount}</span>
              )}
              </button>
            )}
          </div>

          {show.includes('advanced') && showAdvanced && (
            <div style={{ marginTop: 12, paddingTop: 12, borderTop: '1px solid var(--color-border-light)' }}>
              <AdvancedFilters />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
