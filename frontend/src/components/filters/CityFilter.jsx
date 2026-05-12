import { useState, useEffect } from 'react';
import { useFilters } from '../../hooks/useFilters';
import { getCities } from '../../services/api';
import SearchableSelect from '../ui/SearchableSelect';

export default function CityFilter() {
  const { filters, setFilter } = useFilters();
  const [options, setOptions] = useState([]);

  useEffect(() => {
    getCities()
      .then(res => setOptions(res.data.data?.cities || []))
      .catch(() => {});
  }, []);

  return (
    <SearchableSelect
      value={filters.city}
      onChange={v => setFilter('city', v)}
      options={options}
      placeholder="Tüm Şehirler"
      allLabel="Tüm Şehirler"
      minWidth={140}
    />
  );
}
