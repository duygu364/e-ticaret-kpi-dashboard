import { useState, useEffect } from 'react';
import { useFilters } from '../../hooks/useFilters';
import { getCampaigns } from '../../services/api';
import SearchableSelect from '../ui/SearchableSelect';

export default function CampaignFilter() {
  const { filters, setFilter } = useFilters();
  const [options, setOptions] = useState([]);

  useEffect(() => {
    getCampaigns()
      .then(res => setOptions(
        (res.data.data?.campaigns || []).map(c => c.campaign_name ?? c).filter(Boolean)
      ))
      .catch(() => {});
  }, []);

  return (
    <SearchableSelect
      value={filters.campaign}
      onChange={v => setFilter('campaign', v)}
      options={options}
      placeholder="Tüm Kampanyalar"
      allLabel="Tüm Kampanyalar"
      minWidth={180}
    />
  );
}
