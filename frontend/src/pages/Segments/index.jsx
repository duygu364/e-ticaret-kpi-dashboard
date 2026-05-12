import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import PageWrapper from '../../components/layout/PageWrapper';
import {
  getSegments, createSegment, deleteSegment, getSegmentAnalytics,
  getChannels, getCampaigns, getCities,
  getProductBrandList, getProductCategoryList,
} from '../../services/api';
import { formatCurrency, formatNumber } from '../../utils/format';
import { useFilters } from '../../hooks/useFilters';

const inputStyle = {
  width: '100%',
  padding: '9px 13px',
  borderRadius: 8,
  border: '1px solid var(--color-border)',
  fontSize: 13,
  background: 'var(--color-bg-page)',
  color: 'var(--color-text-primary)',
  outline: 'none',
  boxSizing: 'border-box',
};

const selectStyle = { ...inputStyle, cursor: 'pointer', appearance: 'none' };

// Kriter → grup eşlemesi
const CRITERION_GROUP = {
  channel:         'order',
  campaign:        'order',
  city:            'order',
  category:        'product',
  brand:           'product',
  age_group:       'demographic',
  gender:          'demographic',
  min_orders:      'behavioral',
  min_spend:       'behavioral',
  last_order_days: 'behavioral',
};

const GROUP_STYLE = {
  order:       { dot: '#2E90FA' },
  product:     { dot: '#12B76A' },
  demographic: { dot: '#7A5AF8' },
  behavioral:  { dot: '#F79009' },
};

// Kriter → okunabilir etiket
const RULE_LABELS = {
  channel:         'Kanal',
  campaign:        'Kampanya',
  city:            'Şehir',
  category:        'Kategori',
  brand:           'Marka',
  age_group:       'Yaş Grubu',
  gender:          v => v === 'M' ? 'Cinsiyet: Erkek' : v === 'F' ? 'Cinsiyet: Kadın' : `Cinsiyet: ${v}`,
  min_orders:      v => `Min. Sipariş: ${v}`,
  min_spend:       v => `Min. Harcama: ₺${Number(v).toLocaleString('tr-TR')}`,
  last_order_days: v => `Son ${v} günde sipariş`,
};

function ruleChipLabel(key, value) {
  const def = RULE_LABELS[key];
  if (!def) return `${key}: ${value}`;
  if (typeof def === 'function') return def(value);
  return `${def}: ${value}`;
}


function FieldLabel({ children, required }) {
  return (
    <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: 6 }}>
      {children} {required && <span style={{ color: 'var(--color-danger)' }}>*</span>}
    </label>
  );
}

const EMPTY_FORM = {
  name: '', description: '',
  channel: '', campaign: '', city: '',
  category: '', brand: '',
  age_group: '', gender: '',
  min_orders: '', min_spend: '', last_order_days: '',
};

function CreateModal({ onClose, onSave, channels, campaigns, cities, categories, brands }) {
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const set = (k, v) => { setForm(f => ({ ...f, [k]: v })); setErr(''); };

  const handleSave = async () => {
    if (!form.name.trim()) { setErr('Segment adı zorunlu'); return; }
    const rules = {};
    if (form.channel)         rules.channel         = form.channel;
    if (form.campaign)        rules.campaign        = form.campaign;
    if (form.city)            rules.city            = form.city;
    if (form.category)        rules.category        = form.category;
    if (form.brand)           rules.brand           = form.brand;
    if (form.age_group)       rules.age_group       = form.age_group;
    if (form.gender)          rules.gender          = form.gender;
    if (form.min_orders)      rules.min_orders      = Number(form.min_orders);
    if (form.min_spend)       rules.min_spend       = Number(form.min_spend);
    if (form.last_order_days) rules.last_order_days = Number(form.last_order_days);
    setSaving(true);
    try {
      await onSave({ name: form.name.trim(), description: form.description.trim() || null, rules });
      onClose();
    } catch (e) {
      setErr(e.response?.data?.error?.message ?? 'Kayıt başarısız');
    }
    setSaving(false);
  };

  const hasRule = Object.entries(form).some(([k, v]) => k !== 'name' && k !== 'description' && v !== '');

  const sectionTitle = (title) => (
    <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 14, marginTop: 4 }}>
      {title}
    </p>
  );

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 14, padding: 28, width: 520, display: 'flex', flexDirection: 'column', gap: 18, maxHeight: '90vh', overflowY: 'auto' }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-text-primary)', margin: 0 }}>Yeni Segment Oluştur</h3>

        <div>
          <FieldLabel required>Segment Adı</FieldLabel>
          <input style={inputStyle} placeholder="örn. İstanbul — Paid Social" value={form.name} onChange={e => set('name', e.target.value)} />
        </div>

        <div>
          <FieldLabel>Açıklama</FieldLabel>
          <textarea style={{ ...inputStyle, resize: 'vertical', minHeight: 60 }} placeholder="Kısa açıklama…" value={form.description} onChange={e => set('description', e.target.value)} />
        </div>

        <div style={{ borderTop: '1px solid var(--color-border-light)', paddingTop: 16 }}>
          {sectionTitle('Sipariş Kriterleri')}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <div>
                <FieldLabel>Kanal</FieldLabel>
                <select style={selectStyle} value={form.channel} onChange={e => set('channel', e.target.value)}>
                  <option value="">— Tümü —</option>
                  {channels.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
              <div>
                <FieldLabel>Şehir</FieldLabel>
                <select style={selectStyle} value={form.city} onChange={e => set('city', e.target.value)}>
                  <option value="">— Tümü —</option>
                  {cities.map(c => <option key={c} value={c}>{c}</option>)}
                </select>
              </div>
            </div>
            <div>
              <FieldLabel>Kampanya</FieldLabel>
              <select style={selectStyle} value={form.campaign} onChange={e => set('campaign', e.target.value)}>
                <option value="">— Tümü —</option>
                {campaigns.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--color-border-light)', paddingTop: 16 }}>
          {sectionTitle('Ürün Kriterleri')}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <FieldLabel>Kategori</FieldLabel>
              <select style={selectStyle} value={form.category} onChange={e => set('category', e.target.value)}>
                <option value="">— Tümü —</option>
                {categories.map(c => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
            <div>
              <FieldLabel>Marka</FieldLabel>
              <select style={selectStyle} value={form.brand} onChange={e => set('brand', e.target.value)}>
                <option value="">— Tümü —</option>
                {brands.map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            </div>
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--color-border-light)', paddingTop: 16 }}>
          {sectionTitle('Demografik Kriterler')}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
            <div>
              <FieldLabel>Yaş Grubu</FieldLabel>
              <select style={selectStyle} value={form.age_group} onChange={e => set('age_group', e.target.value)}>
                <option value="">— Tümü —</option>
                {['18-24', '25-34', '35-44', '45-54', '55+'].map(g => <option key={g} value={g}>{g}</option>)}
              </select>
            </div>
            <div>
              <FieldLabel>Cinsiyet</FieldLabel>
              <select style={selectStyle} value={form.gender} onChange={e => set('gender', e.target.value)}>
                <option value="">— Tümü —</option>
                <option value="M">Erkek</option>
                <option value="F">Kadın</option>
              </select>
            </div>
          </div>
        </div>

        <div style={{ borderTop: '1px solid var(--color-border-light)', paddingTop: 16 }}>
          {sectionTitle('Davranışsal Kriterler')}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: 12 }}>
            <div>
              <FieldLabel>Min. Sipariş Sayısı</FieldLabel>
              <input style={inputStyle} type="number" min="1" placeholder="örn. 3" value={form.min_orders} onChange={e => set('min_orders', e.target.value)} />
            </div>
            <div>
              <FieldLabel>Min. Harcama (₺)</FieldLabel>
              <input style={inputStyle} type="number" min="0" placeholder="örn. 500" value={form.min_spend} onChange={e => set('min_spend', e.target.value)} />
            </div>
            <div>
              <FieldLabel>Son X Günde Sipariş</FieldLabel>
              <input style={inputStyle} type="number" min="1" placeholder="örn. 90" value={form.last_order_days} onChange={e => set('last_order_days', e.target.value)} />
            </div>
          </div>
          {!hasRule && (
            <p style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 12, fontStyle: 'italic' }}>
              En az bir kriter seçilirse segment anlamlı olur; boş bırakılırsa tüm veriler eşleşir.
            </p>
          )}
        </div>

        {err && <p style={{ fontSize: 12, color: 'var(--color-danger)' }}>{err}</p>}

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button style={{ padding: '8px 18px', borderRadius: 8, fontSize: 13, fontWeight: 600, border: '1px solid var(--color-border)', background: 'transparent', color: 'var(--color-text-secondary)', cursor: 'pointer' }} onClick={onClose}>
            İptal
          </button>
          <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={saving}>
            {saving ? 'Kaydediliyor…' : 'Oluştur'}
          </button>
        </div>
      </div>
    </div>
  );
}

function AnalyticsPanel({ analytics }) {
  const { total_customers, total_orders, total_revenue, aov, top_categories, channel_distribution } = analytics;

  return (
    <div style={{ marginTop: 12, background: 'var(--color-bg-page)', borderRadius: 10, padding: '16px 18px', border: '1px solid var(--color-border-light)', display: 'flex', flexDirection: 'column', gap: 14 }}>
      {/* Özet metrikler */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 10 }}>
        {[
          { label: 'Müşteri', value: formatNumber(total_customers) },
          { label: 'Sipariş', value: formatNumber(total_orders) },
          { label: 'Toplam Ciro', value: formatCurrency(total_revenue) },
          { label: 'Ort. Sepet', value: formatCurrency(aov) },
        ].map(({ label, value }) => (
          <div key={label} style={{ textAlign: 'center' }}>
            <p style={{ fontSize: 11, fontWeight: 600, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 4 }}>{label}</p>
            <p style={{ fontSize: 15, fontWeight: 700, color: 'var(--color-text-primary)' }}>{value}</p>
          </div>
        ))}
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
        {/* Top 3 kategori */}
        {top_categories.length > 0 && (
          <div>
            <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 8 }}>Top Kategoriler</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
              {top_categories.map((c, i) => (
                <div key={c.category} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', width: 14 }}>{i + 1}.</span>
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-primary)', flex: 1 }}>{c.category}</span>
                  <span style={{ fontSize: 11, color: 'var(--color-text-secondary)' }}>{formatCurrency(c.revenue)}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Kanal dağılımı */}
        {channel_distribution.length > 0 && (
          <div>
            <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.4px', marginBottom: 8 }}>Kanal Dağılımı</p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              {channel_distribution.slice(0, 4).map(ch => (
                <div key={ch.channel}>
                  <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 2 }}>
                    <span style={{ fontSize: 11, color: 'var(--color-text-primary)' }}>{ch.channel || 'Bilinmiyor'}</span>
                    <span style={{ fontSize: 11, color: 'var(--color-text-muted)' }}>{ch.pct}%</span>
                  </div>
                  <div style={{ height: 4, borderRadius: 2, background: 'var(--color-border)' }}>
                    <div style={{ height: '100%', borderRadius: 2, background: '#2E90FA', width: `${ch.pct}%` }} />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SegmentCard({ segment, onDelete, onApply }) {
  const [analytics, setAnalytics] = useState(null);
  const [loadingAnalytics, setLoadingAnalytics] = useState(true);
  const [expanded, setExpanded] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [applied, setApplied] = useState(false);

  useEffect(() => {
    getSegmentAnalytics(segment.id)
      .then(r => setAnalytics(r.data.data))
      .catch(() => setAnalytics(null))
      .finally(() => setLoadingAnalytics(false));
  }, [segment.id]);

  const handleDelete = async () => {
    setDeleting(true);
    try { await onDelete(segment.id); } catch (_) {}
    setDeleting(false);
  };

  const rules = typeof segment.rules === 'string' ? JSON.parse(segment.rules) : (segment.rules ?? {});
  const ruleEntries = Object.entries(rules).filter(([, v]) => v !== null && v !== undefined && v !== '');

  return (
    <div style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 12, overflow: 'hidden', display: 'flex', flexDirection: 'column' }}>

      {/* Kart içeriği */}
      <div style={{ padding: '18px 20px 14px', flex: 1 }}>

        {/* Başlık + müşteri sayısı */}
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', marginBottom: 10 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 3 }}>{segment.name}</p>
            {segment.description && (
              <p style={{ fontSize: 12, color: 'var(--color-text-muted)', lineHeight: 1.4 }}>{segment.description}</p>
            )}
          </div>
          <div style={{ flexShrink: 0, marginLeft: 12, textAlign: 'right' }}>
            {loadingAnalytics ? (
              <div style={{ width: 56, height: 18, borderRadius: 4, background: 'var(--color-border-light)' }} />
            ) : analytics ? (
              <span style={{
                display: 'inline-block', fontSize: 11, fontWeight: 700,
                padding: '2px 8px', borderRadius: 4,
                background: 'var(--color-bg-page)', border: '1px solid var(--color-border)',
                color: 'var(--color-text-secondary)',
              }}>
                {formatNumber(analytics.total_customers)} kişi
              </span>
            ) : null}
            <p style={{ fontSize: 10, color: 'var(--color-text-muted)', marginTop: 4 }}>
              {segment.created_at ? new Date(segment.created_at).toLocaleDateString('tr-TR') : ''}
            </p>
          </div>
        </div>

        {/* Kriter chip'leri */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
          {ruleEntries.length > 0 ? ruleEntries.map(([k, v]) => {
            const group = CRITERION_GROUP[k] || 'order';
            const { dot } = GROUP_STYLE[group];
            return (
              <span key={k} style={{
                display: 'inline-flex', alignItems: 'center', gap: 5,
                fontSize: 11, padding: '3px 8px', borderRadius: 4,
                background: 'var(--color-bg-page)',
                border: '1px solid var(--color-border)',
                color: 'var(--color-text-secondary)',
                fontWeight: 500,
              }}>
                <span style={{ width: 5, height: 5, borderRadius: '50%', background: dot, flexShrink: 0 }} />
                {ruleChipLabel(k, v)}
              </span>
            );
          }) : (
            <span style={{ fontSize: 12, color: 'var(--color-text-muted)', fontStyle: 'italic' }}>Kural yok — tüm veriler</span>
          )}
        </div>

        {/* Analytics paneli */}
        {expanded && analytics && (
          <div style={{ marginTop: 12 }}>
            <AnalyticsPanel analytics={analytics} />
          </div>
        )}
        {expanded && !analytics && (
          <div style={{ marginTop: 12, padding: '10px 14px', borderRadius: 8, background: 'var(--color-bg-page)', fontSize: 12, color: 'var(--color-text-muted)' }}>
            Analitik verisi yüklenemedi.
          </div>
        )}

      </div>

      {/* Butonlar — kart altı */}
      {confirming ? (
        <div style={{
          display: 'flex', alignItems: 'center', gap: 10,
          background: 'var(--color-danger-bg)',
          borderTop: '1px solid #FECDCA',
          padding: '10px 16px',
        }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-danger)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
            <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/><path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
          </svg>
          <span style={{ fontSize: 12, color: 'var(--color-danger)', fontWeight: 600, flex: 1 }}>
            Silinecek. Geri alınamaz.
          </span>
          <button
            style={{ padding: '5px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600, border: '1px solid var(--color-border)', background: 'var(--color-bg-card)', color: 'var(--color-text-secondary)', cursor: 'pointer', whiteSpace: 'nowrap' }}
            onClick={() => setConfirming(false)}
            disabled={deleting}
          >
            Vazgeç
          </button>
          <button
            style={{ padding: '5px 14px', borderRadius: 6, fontSize: 12, fontWeight: 700, border: 'none', background: 'var(--color-danger)', color: '#fff', cursor: deleting ? 'not-allowed' : 'pointer', whiteSpace: 'nowrap', opacity: deleting ? 0.7 : 1 }}
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? 'Siliniyor…' : 'Evet, Sil'}
          </button>
        </div>
      ) : (
        <div style={{ display: 'flex', gap: 8, padding: '10px 16px', borderTop: '1px solid var(--color-border-light)' }}>
          <button
            style={{ flex: 1, padding: '7px 0', borderRadius: 8, fontSize: 12, fontWeight: 600, border: '1px solid var(--color-border)', background: expanded ? 'var(--color-brand-light)' : 'transparent', color: expanded ? 'var(--color-brand)' : 'var(--color-text-secondary)', cursor: loadingAnalytics ? 'wait' : 'pointer' }}
            onClick={() => setExpanded(e => !e)}
            disabled={loadingAnalytics}
          >
            {loadingAnalytics ? 'Yükleniyor…' : expanded ? 'Kapat' : 'Analiz'}
          </button>

          <button
            style={{
              flex: 1, padding: '7px 0', borderRadius: 8, fontSize: 12, fontWeight: 600,
              border: applied ? 'none' : '1px solid var(--color-border)',
              background: applied ? 'var(--color-success)' : 'var(--color-bg-page)',
              color: applied ? '#fff' : 'var(--color-text-primary)',
              cursor: 'pointer', transition: 'all 150ms',
            }}
            onClick={() => {
              onApply(rules);
              setApplied(true);
            }}
          >
            {applied ? (
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
                <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
                Uygulandı
              </span>
            ) : 'Filtre Olarak Uygula'}
          </button>

          <button
            style={{ padding: '7px 14px', borderRadius: 8, fontSize: 12, fontWeight: 600, border: '1px solid var(--color-border)', background: 'transparent', color: 'var(--color-danger)', cursor: 'pointer' }}
            onClick={() => setConfirming(true)}
          >
            Sil
          </button>
        </div>
      )}
    </div>
  );
}

export default function Segments() {
  const { setFilters } = useFilters();
  const navigate = useNavigate();
  const [segments, setSegments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [search, setSearch] = useState('');
  const [channels, setChannels] = useState([]);
  const [campaigns, setCampaigns] = useState([]);
  const [cities, setCities] = useState([]);
  const [categories, setCategories] = useState([]);
  const [brands, setBrands] = useState([]);

  const fetchSegments = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getSegments();
      setSegments(res.data.data?.segments ?? []);
    } catch (_) {}
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchSegments();
    getChannels().then(r => setChannels(r.data.data?.channels ?? [])).catch(() => {});
    getCampaigns().then(r => setCampaigns((r.data.data?.campaigns ?? []).map(x => x.campaign_name).filter(Boolean))).catch(() => {});
    getCities().then(r => setCities(r.data.data?.cities ?? [])).catch(() => {});
    getProductCategoryList().then(r => setCategories(r.data.data?.categories ?? [])).catch(() => {});
    getProductBrandList().then(r => setBrands(r.data.data?.brands ?? [])).catch(() => {});
  }, [fetchSegments]);

  const handleSave = async (payload) => {
    await createSegment(payload);
    fetchSegments();
  };

  const handleDelete = async (id) => {
    await deleteSegment(id);
    setSegments(s => s.filter(x => x.id !== id));
  };

  const handleApply = (rules) => {
    setFilters({
      channel:  rules.channel  || '',
      campaign: rules.campaign || '',
      city:     rules.city     || '',
    });
    navigate('/');
  };

  const filtered = search.trim()
    ? segments.filter(s => s.name.toLowerCase().includes(search.toLowerCase()) || (s.description || '').toLowerCase().includes(search.toLowerCase()))
    : segments;

  return (
    <PageWrapper
      title="Segmentler"
      subtitle="Kanal, kampanya, ürün ve demografi bazlı müşteri segmentleri oluştur"
      actions={<button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>+ Yeni Segment</button>}
    >
      {/* Üst bant: toplam sayı + arama */}
      {!loading && segments.length > 0 && (
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 16 }}>
          <span style={{ fontSize: 13, color: 'var(--color-text-secondary)', fontWeight: 600 }}>
            {segments.length} segment
          </span>
          <div style={{ flex: 1, maxWidth: 280, position: 'relative' }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ position: 'absolute', left: 10, top: '50%', transform: 'translateY(-50%)' }}>
              <circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            <input
              style={{ ...inputStyle, paddingLeft: 32, paddingTop: 7, paddingBottom: 7 }}
              placeholder="Segment ara…"
              value={search}
              onChange={e => setSearch(e.target.value)}
            />
          </div>
          {search && (
            <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>
              {filtered.length} sonuç
            </span>
          )}
        </div>
      )}

      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
          {[...Array(3)].map((_, i) => <div key={i} style={{ height: 180, borderRadius: 12, background: 'var(--color-border-light)' }} />)}
        </div>
      ) : segments.length === 0 ? (
        <div style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 12, padding: '64px 32px', textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
            <div style={{ width: 56, height: 56, borderRadius: 14, background: 'var(--color-bg-page)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z"/>
                <line x1="7" y1="7" x2="7.01" y2="7"/>
              </svg>
            </div>
          </div>
          <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 8 }}>Henüz segment yok</p>
          <p style={{ fontSize: 13, color: 'var(--color-text-muted)', marginBottom: 20 }}>
            Kanal, kampanya, ürün veya demografi kriterlerine göre müşteri grupları oluştur
          </p>
          <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>+ Yeni Segment</button>
        </div>
      ) : filtered.length === 0 ? (
        <div style={{ padding: '40px 0', textAlign: 'center' }}>
          <p style={{ fontSize: 14, color: 'var(--color-text-muted)' }}>"{search}" için sonuç bulunamadı</p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: 16 }}>
          {filtered.map(s => (
            <SegmentCard
              key={s.id}
              segment={s}
              onDelete={handleDelete}
              onApply={handleApply}
            />
          ))}
        </div>
      )}

      {showModal && (
        <CreateModal
          onClose={() => setShowModal(false)}
          onSave={handleSave}
          channels={channels}
          campaigns={campaigns}
          cities={cities}
          categories={categories}
          brands={brands}
        />
      )}
    </PageWrapper>
  );
}
