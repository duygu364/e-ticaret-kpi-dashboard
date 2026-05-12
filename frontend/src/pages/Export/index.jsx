import { useState } from 'react';
import PageWrapper from '../../components/layout/PageWrapper';
import FilterPanel from '../../components/filters/FilterPanel';
import { useFilters } from '../../hooks/useFilters';
import { exportData } from '../../services/api';
import { exportToExcel } from '../../utils/exportExcel';

/* ── Sabitler ─────────────────────────────────────────────── */
const CHANNEL_OPTIONS = [
  'Paid Social', 'Paid Search', 'Organic Search', 'Direct',
  'Email', 'Referral', 'Organic Social', 'SMS',
];

const TABLE_ICON_PATHS = {
  kpi_daily_traffic:      <><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></>,
  kpi_daily_ads:          <><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></>,
  kpi_daily_sales:        <><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></>,
  agg_channel_performance:<><line x1="3" y1="3" x2="3" y2="21"/><line x1="3" y1="7" x2="15" y2="7"/><line x1="3" y1="13" x2="21" y2="13"/><line x1="3" y1="19" x2="9" y2="19"/></>,
  agg_campaign_performance:<><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></>,
  agg_product_performance:<><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></>,
  agg_cohort_retention:   <><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></>,
};

function TableIcon({ tableKey }) {
  return (
    <div style={{ width: 38, height: 38, borderRadius: 10, background: 'var(--color-bg-page)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-secondary)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
        {TABLE_ICON_PATHS[tableKey]}
      </svg>
    </div>
  );
}

const TABLES = [
  {
    key:   'kpi_daily_traffic',
    label: 'Günlük Trafik KPI',
    desc:  'Oturum, kullanıcı, dönüşüm, hemen çıkma — GA4 kaynaklı günlük veriler',
    tableFilters: ['channel'],
    cols: [
      { key: 'date',                 label: 'Tarih' },
      { key: 'channel_group',        label: 'Kanal' },
      { key: 'sessions',             label: 'Oturum',             format: 'integer' },
      { key: 'total_users',          label: 'Toplam Kullanıcı',   format: 'integer' },
      { key: 'new_users',            label: 'Yeni Kullanıcı',     format: 'integer' },
      { key: 'conversions',          label: 'Dönüşüm',            format: 'integer' },
      { key: 'bounce_rate',          label: 'Hemen Çıkma',        format: 'percent' },
      { key: 'avg_session_duration', label: 'Ort. Oturum Süresi', format: 'decimal' },
      { key: 'pages_per_session',    label: 'Sayfa / Oturum',     format: 'decimal' },
      { key: 'engagement_rate',      label: 'Etkileşim Oranı',    format: 'percent' },
    ],
  },
  {
    key:   'kpi_daily_ads',
    label: 'Günlük Reklam KPI',
    desc:  'Harcama, gösterim, tıklama, ROAS — Meta + Google Ads birleşik',
    tableFilters: ['platform'],
    cols: [
      { key: 'date',          label: 'Tarih' },
      { key: 'platform',      label: 'Platform' },
      { key: 'campaign_name', label: 'Kampanya' },
      { key: 'impressions',   label: 'Gösterim',  format: 'integer' },
      { key: 'clicks',        label: 'Tıklama',   format: 'integer' },
      { key: 'spend',         label: 'Harcama',   format: 'currency' },
      { key: 'ctr',           label: 'CTR',       format: 'percent' },
      { key: 'cpc',           label: 'CPC',       format: 'currency' },
      { key: 'revenue',       label: 'Ciro',      format: 'currency' },
      { key: 'roas',          label: 'ROAS',      format: 'decimal' },
    ],
  },
  {
    key:   'kpi_daily_sales',
    label: 'Günlük Satış KPI',
    desc:  'Net ciro, sipariş sayısı, yeni/geri dönen müşteri geliri',
    tableFilters: [],
    cols: [
      { key: 'date',                       label: 'Tarih' },
      { key: 'total_orders',               label: 'Toplam Sipariş',         format: 'integer' },
      { key: 'total_items_sold',           label: 'Satılan Ürün',           format: 'integer' },
      { key: 'net_revenue',                label: 'Net Ciro',               format: 'currency' },
      { key: 'avg_order_value',            label: 'Ort. Sepet',             format: 'currency' },
      { key: 'new_customer_revenue',       label: 'Yeni Müşteri Geliri',    format: 'currency' },
      { key: 'returning_customer_revenue', label: 'Geri Dönen Müşteri Geliri', format: 'currency' },
      { key: 'refund_rate',                label: 'İade Oranı',             format: 'percent' },
      { key: 'repeat_purchase_rate',       label: 'Tekrar Satın Alma',      format: 'percent' },
    ],
  },
  {
    key:   'agg_channel_performance',
    label: 'Kanal Performansı',
    desc:  'Kanal bazlı ciro, oturum, sipariş, ROAS ve dönüşüm oranı',
    tableFilters: ['channel'],
    cols: [
      { key: 'date',            label: 'Tarih' },
      { key: 'channel_group',   label: 'Kanal' },
      { key: 'sessions',        label: 'Oturum',         format: 'integer' },
      { key: 'total_users',     label: 'Kullanıcı',      format: 'integer' },
      { key: 'orders',          label: 'Sipariş',         format: 'integer' },
      { key: 'net_revenue',     label: 'Net Ciro',        format: 'currency' },
      { key: 'spend',           label: 'Harcama',         format: 'currency' },
      { key: 'roas',            label: 'ROAS',            format: 'decimal' },
      { key: 'conversion_rate', label: 'Dönüşüm Oranı',  format: 'percent' },
      { key: 'avg_order_value', label: 'Ort. Sepet',      format: 'currency' },
    ],
  },
  {
    key:   'agg_campaign_performance',
    label: 'Kampanya Performansı',
    desc:  'Kampanya bazlı harcama, gelir, ROAS — Meta ve Google birleşik',
    tableFilters: ['platform'],
    cols: [
      { key: 'date',          label: 'Tarih' },
      { key: 'campaign_name', label: 'Kampanya' },
      { key: 'platform',      label: 'Platform' },
      { key: 'impressions',   label: 'Gösterim',    format: 'integer' },
      { key: 'clicks',        label: 'Tıklama',     format: 'integer' },
      { key: 'spend',         label: 'Harcama',     format: 'currency' },
      { key: 'ctr',           label: 'CTR',         format: 'percent' },
      { key: 'revenue',       label: 'Ciro',        format: 'currency' },
      { key: 'roas',          label: 'ROAS',        format: 'decimal' },
      { key: 'avg_order_value', label: 'Ort. Sepet', format: 'currency' },
    ],
  },
  {
    key:   'agg_product_performance',
    label: 'Ürün Performansı',
    desc:  'Görüntülenme, satın alma, gelir, dönüşüm oranları — ürün bazlı',
    tableFilters: ['brand', 'category'],
    cols: [
      { key: 'date',                 label: 'Tarih' },
      { key: 'item_id',              label: 'SKU' },
      { key: 'product_name',         label: 'Ürün' },
      { key: 'category',             label: 'Kategori' },
      { key: 'brand',                label: 'Marka' },
      { key: 'items_viewed',         label: 'Görüntüleme',   format: 'integer' },
      { key: 'items_added_to_cart',  label: 'Sepete Ekleme', format: 'integer' },
      { key: 'items_purchased',      label: 'Satış',         format: 'integer' },
      { key: 'orders_count',         label: 'Sipariş',        format: 'integer' },
      { key: 'revenue',              label: 'Ciro',           format: 'currency' },
      { key: 'cart_to_view_rate',    label: 'Sepet Oranı',   format: 'percent' },
      { key: 'purchase_rate',        label: 'Satın Al Oranı', format: 'percent' },
    ],
  },
  {
    key:   'agg_cohort_retention',
    label: 'Kohort Tutma',
    desc:  'Müşteri kohort tutma oranları ve gelir — ay bazlı',
    tableFilters: [],
    cols: [
      { key: 'cohort_month',    label: 'Kohort Ayı' },
      { key: 'offset_month',    label: 'Ay Farkı',        format: 'integer' },
      { key: 'total_customers', label: 'Toplam Müşteri',  format: 'integer' },
      { key: 'active_customers', label: 'Aktif Müşteri',  format: 'integer' },
      { key: 'retention_rate',  label: 'Retention Oranı', format: 'percent' },
      { key: 'revenue',         label: 'Gelir',           format: 'currency' },
      { key: 'avg_order_value', label: 'Ort. Sepet',      format: 'currency' },
    ],
  },
];

/* ── Compact Select ────────────────────────────────────────── */
const selectStyle = {
  padding: '5px 28px 5px 9px', borderRadius: 6, border: '1px solid var(--color-border)',
  fontSize: 12, background: 'var(--color-bg-page)', color: 'var(--color-text-primary)',
  cursor: 'pointer', outline: 'none', appearance: 'none', fontFamily: 'inherit', minWidth: 120,
  backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'10\' height=\'10\' viewBox=\'0 0 12 12\'%3E%3Cpath fill=\'%23667085\' d=\'M6 8L1 3h10z\'/%3E%3C/svg%3E")',
  backgroundRepeat: 'no-repeat', backgroundPosition: 'right 8px center',
};

/* ── Kart bazlı filtreler ────────────────────────────────── */
function TableFilters({ tableFilters, localFilters, setLocalFilters }) {
  if (!tableFilters || tableFilters.length === 0) return null;

  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, padding: '10px 0', borderTop: '1px solid var(--color-border-light)' }}>
      {tableFilters.includes('channel') && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <label style={{ fontSize: 11, color: 'var(--color-text-muted)', fontWeight: 600 }}>Kanal</label>
          <select style={selectStyle} value={localFilters.channel || ''} onChange={e => setLocalFilters(f => ({ ...f, channel: e.target.value }))}>
            <option value="">Tümü</option>
            {CHANNEL_OPTIONS.map(ch => <option key={ch} value={ch}>{ch}</option>)}
          </select>
        </div>
      )}
      {tableFilters.includes('platform') && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <label style={{ fontSize: 11, color: 'var(--color-text-muted)', fontWeight: 600 }}>Platform</label>
          <select style={selectStyle} value={localFilters.platform || ''} onChange={e => setLocalFilters(f => ({ ...f, platform: e.target.value }))}>
            <option value="">Tümü</option>
            <option value="meta">Meta Ads</option>
            <option value="google">Google Ads</option>
          </select>
        </div>
      )}
      {tableFilters.includes('brand') && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <label style={{ fontSize: 11, color: 'var(--color-text-muted)', fontWeight: 600 }}>Marka</label>
          <input
            style={{ ...selectStyle, backgroundImage: 'none', paddingRight: 9 }}
            placeholder="Tüm markalar"
            value={localFilters.brand || ''}
            onChange={e => setLocalFilters(f => ({ ...f, brand: e.target.value }))}
          />
        </div>
      )}
      {tableFilters.includes('category') && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <label style={{ fontSize: 11, color: 'var(--color-text-muted)', fontWeight: 600 }}>Kategori</label>
          <input
            style={{ ...selectStyle, backgroundImage: 'none', paddingRight: 9 }}
            placeholder="Tüm kategoriler"
            value={localFilters.category || ''}
            onChange={e => setLocalFilters(f => ({ ...f, category: e.target.value }))}
          />
        </div>
      )}
    </div>
  );
}

/* ── Excel indirme butonu ───────────────────────────────── */
function DownloadButton({ table, apiParams, localFilters }) {
  const [loading, setLoading] = useState(false);
  const [done,    setDone]    = useState(false);
  const [err,     setErr]     = useState(null);

  const handleDownload = async () => {
    setLoading(true);
    setDone(false);
    setErr(null);
    try {
      const params = {
        date_from: apiParams.date_from,
        date_to:   apiParams.date_to,
        ...Object.fromEntries(Object.entries(localFilters).filter(([, v]) => v)),
      };
      const res  = await exportData(table.key, params);
      const rows = res.data.data?.rows ?? [];
      if (rows.length === 0) {
        setErr('Bu dönemde veri bulunamadı.');
        setLoading(false);
        return;
      }
      exportToExcel(rows, table.cols, table.key, table.label);
      setDone(true);
      setTimeout(() => setDone(false), 3000);
    } catch (e) {
      setErr(e.response?.data?.error?.message ?? 'İndirme başarısız');
    }
    setLoading(false);
  };

  return (
    <div>
      <button
        className={`btn btn-sm ${done ? '' : 'btn-secondary'}`}
        style={done
          ? { background: 'var(--color-success)', color: '#fff', borderColor: 'var(--color-success)' }
          : { opacity: loading ? 0.7 : 1 }
        }
        onClick={handleDownload}
        disabled={loading}
      >
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          {loading ? (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" style={{ animation: 'spin 1s linear infinite' }}><path d="M21 12a9 9 0 1 1-6.219-8.56"/></svg>
          ) : done ? (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          ) : (
            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></svg>
          )}
          {loading ? 'İndiriliyor…' : done ? 'İndirildi' : 'Excel İndir'}
        </span>
      </button>
      {err && (
        <p style={{ marginTop: 6, fontSize: 11, color: 'var(--color-danger)' }}>{err}</p>
      )}
    </div>
  );
}

/* ── Tablo kartı (filtreli) ─────────────────────────────── */
function TableCard({ table, apiParams }) {
  const [localFilters, setLocalFilters] = useState({});

  return (
    <div style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 12, padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
        <TableIcon tableKey={table.key} />
        <div style={{ flex: 1 }}>
          <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 4 }}>{table.label}</p>
          <p style={{ fontSize: 12, color: 'var(--color-text-muted)', lineHeight: 1.5 }}>{table.desc}</p>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
        {table.cols.filter(c => c.key !== 'date' && c.key !== 'cohort_month').map(c => (
          <span key={c.key} style={{ fontSize: 10, padding: '2px 7px', borderRadius: 4, background: 'var(--color-bg-page)', border: '1px solid var(--color-border-light)', color: 'var(--color-text-muted)', whiteSpace: 'nowrap' }}>
            {c.label}
          </span>
        ))}
      </div>

      {/* Tablo bazlı filtreler */}
      <TableFilters tableFilters={table.tableFilters} localFilters={localFilters} setLocalFilters={setLocalFilters} />

      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', paddingTop: 8, borderTop: '1px solid var(--color-border-light)' }}>
        <code style={{ fontSize: 11, color: 'var(--color-text-muted)', fontFamily: 'monospace' }}>{table.key}</code>
        <DownloadButton table={table} apiParams={apiParams} localFilters={localFilters} />
      </div>
    </div>
  );
}

/* ── Sayfa ──────────────────────────────────────────────── */
export default function Export() {
  const { apiParams } = useFilters();

  return (
    <PageWrapper
      title="Veri Dışa Aktarma"
      subtitle="KPI ve aggregation tablolarını Excel formatında indirin"
    >
      <div style={{ marginBottom: 28 }}>
        <FilterPanel show={['date']} />
      </div>

      <div style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 12, padding: '12px 16px', marginBottom: 24, display: 'flex', alignItems: 'center', gap: 10 }}>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
          <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
        </svg>
        <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
          Seçili tarih aralığı ve tablo filtreleri indirilen verilere uygulanır. İndirilen dosyalar <strong>.xlsx</strong> formatındadır.
        </span>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: 16 }}>
        {TABLES.map(t => (
          <TableCard key={t.key} table={t} apiParams={apiParams} />
        ))}
      </div>
    </PageWrapper>
  );
}
