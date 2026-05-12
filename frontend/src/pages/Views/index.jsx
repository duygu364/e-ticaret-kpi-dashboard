import { useEffect, useState, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import PageWrapper from '../../components/layout/PageWrapper';
import { useFilters } from '../../hooks/useFilters';
import { getViews, createView, deleteView, setViewDefault, removeViewDefault } from '../../services/api';

const FILTER_LABELS = {
  channel:     'Kanal',
  campaign:    'Kampanya',
  device:      'Cihaz',
  city:        'Şehir',
  revenue_min: 'Min. Gelir',
  revenue_max: 'Maks. Gelir',
  roas_min:    'Min. ROAS',
  roas_max:    'Maks. ROAS',
};

const TR_MONTHS = ['Oca','Şub','Mar','Nis','May','Haz','Tem','Ağu','Eyl','Eki','Kas','Ara'];

function formatDate(iso) {
  if (!iso) return null;
  const d = new Date(iso + 'T00:00:00');
  return `${String(d.getDate()).padStart(2,'0')} ${TR_MONTHS[d.getMonth()]} ${d.getFullYear()}`;
}

function filterSummary(filters) {
  return Object.entries(filters ?? {})
    .filter(([k, v]) => v !== null && v !== undefined && v !== '' && k !== 'date_from' && k !== 'date_to')
    .map(([k, v]) => ({ label: FILTER_LABELS[k] ?? k, value: String(v) }));
}

function Modal({ onClose, onSave, filters }) {
  const [name, setName] = useState('');
  const [desc, setDesc] = useState('');
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState('');

  const dateFrom = formatDate(filters?.date_from);
  const dateTo   = formatDate(filters?.date_to);
  const chips    = filterSummary(filters);

  const handleSave = async () => {
    if (!name.trim()) { setErr('Görünüm adı zorunlu'); return; }
    setSaving(true);
    try {
      let hiddenWidgets = [];
      try {
        const s = localStorage.getItem('dashboard_hidden_widgets');
        if (s) hiddenWidgets = JSON.parse(s);
      } catch (_) {}
      await onSave({ name: name.trim(), description: desc.trim(), filters, layout: { hidden: hiddenWidgets } });
      onClose();
    } catch (e) {
      setErr(e.response?.data?.error?.message ?? 'Kayıt başarısız');
    }
    setSaving(false);
  };

  const inputStyle = {
    width: '100%', padding: '9px 13px', borderRadius: 8,
    border: '1px solid var(--color-border)', fontSize: 13,
    background: 'var(--color-bg-page)', color: 'var(--color-text-primary)',
    outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit',
  };

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 14, padding: 28, width: 440, display: 'flex', flexDirection: 'column', gap: 18 }}>
        <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-text-primary)', margin: 0 }}>
          Görünüm Kaydet
        </h3>

        <div>
          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: 6 }}>
            Görünüm Adı <span style={{ color: 'var(--color-danger)' }}>*</span>
          </label>
          <input
            style={inputStyle}
            placeholder="örn. Q1 2025 — Paid Social"
            value={name}
            onChange={e => { setName(e.target.value); setErr(''); }}
          />
        </div>

        <div>
          <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: 6 }}>
            Açıklama
          </label>
          <textarea
            style={{ ...inputStyle, resize: 'vertical', minHeight: 64 }}
            placeholder="Bu görünüm hakkında kısa not…"
            value={desc}
            onChange={e => setDesc(e.target.value)}
          />
        </div>

        <div style={{ background: 'var(--color-bg-page)', borderRadius: 8, padding: '12px 14px' }}>
          <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 8 }}>
            Kaydedilecek Filtreler
          </p>
          {dateFrom && dateTo && (
            <p style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: chips.length > 0 ? 8 : 0 }}>
              {dateFrom} – {dateTo}
            </p>
          )}
          {chips.length > 0 ? (
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
              {chips.map(({ label, value }) => (
                <span key={label} style={{ fontSize: 11, padding: '2px 8px', borderRadius: 4, background: 'var(--color-brand-light)', border: '1px solid var(--color-brand-border)', color: 'var(--color-brand)' }}>
                  {label}: {value}
                </span>
              ))}
            </div>
          ) : !dateFrom && (
            <p style={{ fontSize: 12, color: 'var(--color-text-muted)', fontStyle: 'italic' }}>
              Aktif filtre yok — tüm veriler kaydedilecek
            </p>
          )}
        </div>

        {err && <p style={{ fontSize: 12, color: 'var(--color-danger)', margin: 0 }}>{err}</p>}

        <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
          <button
            style={{ padding: '8px 18px', borderRadius: 8, fontSize: 13, fontWeight: 600, border: '1px solid var(--color-border)', background: 'transparent', color: 'var(--color-text-secondary)', cursor: 'pointer', fontFamily: 'inherit' }}
            onClick={onClose}
          >
            İptal
          </button>
          <button className="btn btn-primary btn-sm" onClick={handleSave} disabled={saving}>
            {saving ? 'Kaydediliyor…' : 'Kaydet'}
          </button>
        </div>
      </div>
    </div>
  );
}

function KebabMenu({ isDefault, settingDefault, onSetDefault, onUnsetDefault, onDelete }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    function handle(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener('mousedown', handle);
    return () => document.removeEventListener('mousedown', handle);
  }, [open]);

  const menuItem = (onClick, children, danger = false) => (
    <button
      onClick={() => { setOpen(false); onClick(); }}
      style={{
        display: 'flex', alignItems: 'center', gap: 9,
        width: '100%', padding: '9px 14px',
        background: 'none', border: 'none', cursor: 'pointer',
        fontSize: 12, fontWeight: 500, textAlign: 'left',
        color: danger ? 'var(--color-danger)' : 'var(--color-text-primary)',
        fontFamily: 'inherit',
      }}
      onMouseEnter={e => e.currentTarget.style.background = danger ? 'var(--color-danger-bg)' : 'var(--color-bg-page)'}
      onMouseLeave={e => e.currentTarget.style.background = 'none'}
    >
      {children}
    </button>
  );

  return (
    <div ref={ref} style={{ position: 'relative' }}>
      <button
        onClick={() => setOpen(o => !o)}
        style={{
          display: 'flex', alignItems: 'center', justifyContent: 'center',
          width: 34, height: 34, borderRadius: 8,
          border: '1px solid var(--color-border)',
          background: open ? 'var(--color-bg-page)' : 'transparent',
          cursor: 'pointer', color: 'var(--color-text-secondary)',
          flexShrink: 0,
        }}
        title="Daha fazla seçenek"
      >
        <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor">
          <circle cx="12" cy="5" r="1.5"/><circle cx="12" cy="12" r="1.5"/><circle cx="12" cy="19" r="1.5"/>
        </svg>
      </button>

      {open && (
        <div style={{
          position: 'absolute', top: 'calc(100% + 6px)', right: 0,
          background: 'var(--color-bg-card)',
          border: '1px solid var(--color-border)',
          borderRadius: 10,
          boxShadow: '0 4px 16px rgba(0,0,0,0.10)',
          zIndex: 50,
          minWidth: 180,
          overflow: 'hidden',
          padding: '4px 0',
        }}>
          <button
            onClick={() => { if (!settingDefault) { setOpen(false); isDefault ? onUnsetDefault() : onSetDefault(); } }}
            disabled={settingDefault}
            style={{
              display: 'flex', alignItems: 'center', gap: 9,
              width: '100%', padding: '9px 14px',
              background: 'none', border: 'none',
              cursor: settingDefault ? 'default' : 'pointer',
              fontSize: 12, fontWeight: 500, textAlign: 'left',
              color: isDefault ? 'var(--color-success)' : 'var(--color-text-primary)',
              fontFamily: 'inherit',
              opacity: settingDefault ? 0.5 : 1,
            }}
            onMouseEnter={e => { if (!settingDefault) e.currentTarget.style.background = 'var(--color-bg-page)'; }}
            onMouseLeave={e => e.currentTarget.style.background = 'none'}
          >
            <svg width="13" height="13" viewBox="0 0 24 24" fill={isDefault ? 'var(--color-success)' : 'none'} stroke={isDefault ? 'var(--color-success)' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
            </svg>
            {settingDefault ? 'Kaydediliyor…' : isDefault ? 'Varsayılanı Kaldır' : 'Varsayılan Yap'}
          </button>

          <div style={{ height: 1, background: 'var(--color-border-light)', margin: '4px 0' }} />

          {menuItem(onDelete, (
            <>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
                <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
              </svg>
              Sil
            </>
          ), true)}
        </div>
      )}
    </div>
  );
}

function ViewCard({ view, onDelete, onLoad, onSetDefault, onUnsetDefault }) {
  const navigate = useNavigate();
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [settingDefault, setSettingDefault] = useState(false);

  const isDefault = view.is_default === 1 || view.is_default === true;

  const handleDelete = async () => {
    setDeleting(true);
    try { await onDelete(view.id); } catch (_) {}
    setDeleting(false);
    setConfirming(false);
  };

  const handleSetDefault = async () => {
    setSettingDefault(true);
    try { await onSetDefault(view.id); } catch (_) {}
    setSettingDefault(false);
  };

  const handleUnsetDefault = async () => {
    setSettingDefault(true);
    try { await onUnsetDefault(view.id); } catch (_) {}
    setSettingDefault(false);
  };

  const handleOpen = () => {
    onLoad(view);
    navigate('/');
  };

  const f = view.filters ?? {};
  const dateFrom = formatDate(f.date_from);
  const dateTo   = formatDate(f.date_to);
  const chips    = filterSummary(f);
  const createdAt = view.created_at
    ? new Date(view.created_at).toLocaleDateString('tr-TR', { day: 'numeric', month: 'short', year: 'numeric' })
    : '';

  return (
    <div style={{
      background: 'var(--color-bg-card)',
      border: isDefault ? '1px solid #A9DFC5' : '1px solid var(--color-border)',
      borderRadius: 12, overflow: 'hidden',
      display: 'flex', flexDirection: 'column',
    }}>

      {/* Body */}
      <div style={{ padding: '16px 16px 14px', display: 'flex', flexDirection: 'column', gap: 8, flex: 1 }}>

        {/* Başlık satırı: ad | ★ | ⋮ */}
        <div style={{ display: 'flex', alignItems: 'flex-start', gap: 8 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 5, flex: 1, minWidth: 0 }}>
            {isDefault && (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="var(--color-success)" stroke="none" style={{ flexShrink: 0 }}>
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2"/>
              </svg>
            )}
            <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--color-text-primary)', wordBreak: 'break-word', margin: 0 }}>
              {view.name}
            </p>
          </div>
          <KebabMenu
            isDefault={isDefault}
            settingDefault={settingDefault}
            onSetDefault={handleSetDefault}
            onUnsetDefault={handleUnsetDefault}
            onDelete={() => setConfirming(true)}
          />
        </div>


        {/* Açıklama */}
        {view.description && (
          <p style={{ fontSize: 12, color: 'var(--color-text-muted)', margin: 0, lineHeight: 1.5 }}>
            {view.description}
          </p>
        )}

        {/* Filtreler */}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5, marginTop: 2 }}>
          {dateFrom && dateTo && (
            <span style={{
              fontSize: 11, fontWeight: 600, padding: '3px 8px', borderRadius: 4,
              background: 'var(--color-bg-page)', border: '1px solid var(--color-border)',
              color: 'var(--color-text-primary)',
            }}>
              {dateFrom} – {dateTo}
            </span>
          )}
          {chips.map(({ label, value }) => (
            <span key={label} style={{
              fontSize: 11, padding: '3px 8px', borderRadius: 4,
              background: 'var(--color-bg-page)', border: '1px solid var(--color-border)',
              color: 'var(--color-text-secondary)',
            }}>
              {label}: {value}
            </span>
          ))}
          {!dateFrom && chips.length === 0 && (
            <span style={{ fontSize: 11, color: 'var(--color-text-muted)', fontStyle: 'italic' }}>
              Filtre yok — tüm veriler
            </span>
          )}
        </div>

        {/* Oluşturma tarihi */}
        {createdAt && (
          <p style={{ fontSize: 10, color: 'var(--color-text-muted)', margin: 0 }}>{createdAt}</p>
        )}
      </div>

      {/* Silme onay bandı */}
      {confirming && (
        <div style={{
          borderTop: '1px solid #FECDCA', background: 'var(--color-danger-bg)',
          padding: '11px 16px', display: 'flex', alignItems: 'center', gap: 10,
        }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="var(--color-danger)" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ flexShrink: 0 }}>
            <polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/>
            <path d="M10 11v6"/><path d="M14 11v6"/><path d="M9 6V4h6v2"/>
          </svg>
          <p style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-danger)', flex: 1, margin: 0 }}>
            Silinecek. Geri alınamaz.
          </p>
          <button
            style={{ padding: '5px 12px', borderRadius: 6, fontSize: 12, fontWeight: 600, border: '1px solid var(--color-border)', background: 'transparent', color: 'var(--color-text-secondary)', cursor: 'pointer', fontFamily: 'inherit' }}
            onClick={() => setConfirming(false)}
          >
            Vazgeç
          </button>
          <button
            style={{ padding: '5px 14px', borderRadius: 6, fontSize: 12, fontWeight: 600, border: 'none', background: 'var(--color-danger)', color: '#fff', cursor: deleting ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}
            onClick={handleDelete}
            disabled={deleting}
          >
            {deleting ? 'Siliniyor…' : 'Evet, Sil'}
          </button>
        </div>
      )}

      {/* Aksiyon bar */}
      {!confirming && (
        <div style={{ borderTop: '1px solid var(--color-border-light)', padding: '10px 14px' }}>
          <button
            style={{
              width: '100%', padding: '8px 0', borderRadius: 8,
              fontSize: 12, fontWeight: 600,
              border: '1px solid var(--color-border)',
              background: 'var(--color-bg-page)',
              color: 'var(--color-text-primary)',
              cursor: 'pointer', fontFamily: 'inherit',
            }}
            onClick={handleOpen}
          >
            Dashboard'da Aç
          </button>
        </div>
      )}
    </div>
  );
}

export default function Views() {
  const { apiParams, setFilters } = useFilters();
  const [views, setViews] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState('');

  const fetchViews = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getViews();
      setViews(res.data.data?.views ?? []);
    } catch (_) {}
    setLoading(false);
  }, []);

  useEffect(() => { fetchViews(); }, [fetchViews]);

  const showToast = (msg) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2500);
  };

  const handleSave = async (payload) => {
    await createView(payload);
    fetchViews();
    showToast('Görünüm kaydedildi');
  };

  const handleDelete = async (id) => {
    await deleteView(id);
    setViews(v => v.filter(x => x.id !== id));
    showToast('Görünüm silindi');
  };

  const handleLoad = (view) => {
    const f = view.filters ?? {};
    setFilters({
      dateFrom:   f.date_from   ?? '',
      dateTo:     f.date_to     ?? '',
      channel:    f.channel     ?? '',
      campaign:   f.campaign    ?? '',
      device:     f.device      ?? '',
      city:       f.city        ?? '',
      revenueMin: f.revenue_min ?? '',
      revenueMax: f.revenue_max ?? '',
      roasMin:    f.roas_min    ?? '',
      roasMax:    f.roas_max    ?? '',
    });
    const hidden = view.layout?.hidden;
    if (Array.isArray(hidden) && hidden.length > 0) {
      localStorage.setItem('dashboard_hidden_widgets', JSON.stringify(hidden));
    } else {
      localStorage.removeItem('dashboard_hidden_widgets');
    }
  };

  const handleSetDefault = async (id) => {
    try {
      await setViewDefault(id);
      setViews(v => v.map(x => ({ ...x, is_default: x.id === id ? 1 : 0 })));
      showToast('Varsayılan görünüm ayarlandı');
    } catch (e) {
      showToast('Hata: ' + (e.response?.data?.error?.message ?? 'Bilinmeyen hata'));
    }
  };

  const handleUnsetDefault = async (id) => {
    try {
      await removeViewDefault(id);
      setViews(v => v.map(x => ({ ...x, is_default: x.id === id ? 0 : x.is_default })));
      showToast('Varsayılan kaldırıldı');
    } catch (e) {
      showToast('Hata: ' + (e.response?.data?.error?.message ?? 'Bilinmeyen hata'));
    }
  };

  return (
    <PageWrapper
      title="Kaydedilmiş Görünümler"
      subtitle="Dashboard filtre kombinasyonlarını kaydet ve tekrar uygula"
      actions={
        <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
          + Mevcut Filtreleri Kaydet
        </button>
      }
    >
      {toast && (
        <div style={{
          position: 'fixed', top: 24, right: 24, zIndex: 2000,
          background: 'var(--color-success)', color: '#fff',
          padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 600,
          boxShadow: '0 4px 16px rgba(0,0,0,0.15)',
        }}>
          {toast}
        </div>
      )}

      {loading ? (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {[...Array(3)].map((_, i) => (
            <div key={i} style={{ height: 180, borderRadius: 12, background: 'var(--color-border-light)' }} />
          ))}
        </div>
      ) : views.length === 0 ? (
        <div style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 12, padding: '64px 32px', textAlign: 'center' }}>
          <div style={{ display: 'flex', justifyContent: 'center', marginBottom: 16 }}>
            <div style={{ width: 56, height: 56, borderRadius: 14, background: 'var(--color-bg-page)', border: '1px solid var(--color-border)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="var(--color-text-muted)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>
              </svg>
            </div>
          </div>
          <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 8 }}>
            Henüz kaydedilmiş görünüm yok
          </p>
          <p style={{ fontSize: 13, color: 'var(--color-text-muted)', marginBottom: 20 }}>
            Dashboard'da filtreler uygula, ardından buradan kaydet
          </p>
          <button className="btn btn-primary btn-sm" onClick={() => setShowModal(true)}>
            + Mevcut Filtreleri Kaydet
          </button>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', gap: 16 }}>
          {views.map(v => (
            <ViewCard
              key={v.id}
              view={v}
              onDelete={handleDelete}
              onLoad={handleLoad}
              onSetDefault={handleSetDefault}
              onUnsetDefault={handleUnsetDefault}
            />
          ))}
        </div>
      )}

      {showModal && (
        <Modal filters={apiParams} onClose={() => setShowModal(false)} onSave={handleSave} />
      )}
    </PageWrapper>
  );
}
