import { createContext, useContext, useState, useCallback, createElement } from 'react';

function getDefaultDates() {
  return { dateFrom: '', dateTo: '' };
}

const DEFAULT_FILTERS = {
  ...getDefaultDates(),
  channel: '',
  campaign: '',
  device: '',
  city: '',
  segmentId: '',
  segmentName: '',
  revenueMin: '',
  revenueMax: '',
  roasMin: '',
  roasMax: '',
  ordersMin: '',
  ordersMax: '',
};

// Segment chip'i manuel dimension değişikliğinde otomatik temizlenir
const SEGMENT_RESET_KEYS = new Set(['channel', 'campaign', 'city']);
// API'ye gönderilmez — sadece UI state
const EXCLUDE_FROM_API = new Set(['segmentId', 'segmentName']);

const FilterContext = createContext(null);

export function FilterProvider({ children }) {
  const [filters, setFiltersState] = useState(DEFAULT_FILTERS);

  const setFilter = useCallback((key, value) => {
    setFiltersState(prev => {
      const next = { ...prev, [key]: value };
      if (SEGMENT_RESET_KEYS.has(key)) {
        next.segmentId   = '';
        next.segmentName = '';
      }
      return next;
    });
  }, []);

  const setFilters = useCallback((updates) => {
    setFiltersState(prev => ({ ...prev, ...updates }));
  }, []);

  const resetFilters = useCallback(() => {
    setFiltersState({ ...DEFAULT_FILTERS, ...getDefaultDates() });
  }, []);

  // Boş ve UI-only değerleri atarak API'ye gönderilecek temiz params objesi
  const apiParams = Object.fromEntries(
    Object.entries(filters)
      .filter(([k, v]) => v !== '' && !EXCLUDE_FROM_API.has(k))
      .map(([k, v]) => {
        const urlKeyMap = {
          dateFrom: 'date_from',
          dateTo: 'date_to',
          revenueMin: 'revenue_min',
          revenueMax: 'revenue_max',
          roasMin: 'roas_min',
          roasMax: 'roas_max',
          ordersMin: 'orders_min',
          ordersMax: 'orders_max',
        };
        return [urlKeyMap[k] ?? k, v];
      })
  );

  return createElement(
    FilterContext.Provider,
    { value: { filters, setFilter, setFilters, resetFilters, apiParams } },
    children
  );
}

export function useFilters() {
  const ctx = useContext(FilterContext);
  if (!ctx) throw new Error('useFilters must be used within FilterProvider');
  return ctx;
}
