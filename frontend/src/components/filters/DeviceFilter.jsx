import { useState, useEffect } from 'react';
import { useFilters } from '../../hooks/useFilters';
import { getDevices } from '../../services/api';
import SearchableSelect from '../ui/SearchableSelect';

export default function DeviceFilter() {
  const { filters, setFilter } = useFilters();
  const [options, setOptions] = useState([]);

  useEffect(() => {
    getDevices()
      .then(res => setOptions(res.data.data?.devices || []))
      .catch(() => {});
  }, []);

  return (
    <SearchableSelect
      value={filters.device}
      onChange={v => setFilter('device', v)}
      options={options}
      placeholder="Tüm Cihazlar"
      allLabel="Tüm Cihazlar"
      minWidth={140}
    />
  );
}
