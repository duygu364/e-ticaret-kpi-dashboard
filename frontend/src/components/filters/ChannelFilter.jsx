import { useState, useEffect } from 'react';
import { useFilters } from '../../hooks/useFilters';
import { getChannels } from '../../services/api';
import SearchableSelect from '../ui/SearchableSelect';

export default function ChannelFilter() {
  const { filters, setFilter } = useFilters();
  const [options, setOptions] = useState([]);

  useEffect(() => {
    getChannels()
      .then(res => setOptions(res.data.data?.channels || []))
      .catch(() => {});
  }, []);

  return (
    <SearchableSelect
      value={filters.channel}
      onChange={v => setFilter('channel', v)}
      options={options}
      placeholder="Tüm Kanallar"
      allLabel="Tüm Kanallar"
      minWidth={150}
    />
  );
}
