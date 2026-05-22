import { useState, useEffect, useRef } from 'react';
import { useAuth } from '../../../contexts/AuthContext';
import { updateMe, changePassword, getMe } from '../../../services/api';

// ---- Rol sistemi ----
const ROLE_CONFIG = {
  admin:     { label: 'Admin',         avatarBg: '#EE3423', badgeBg: 'var(--color-brand-light)',   badgeColor: 'var(--color-brand)' },
  marketing: { label: 'Pazarlama',     avatarBg: '#026AA2', badgeBg: '#EFF8FF',                   badgeColor: '#026AA2' },
  ecommerce: { label: 'E-ticaret',     avatarBg: '#027A48', badgeBg: '#ECFDF3',                   badgeColor: '#027A48' },
  manager:   { label: 'Yönetici',      avatarBg: '#6941C6', badgeBg: '#F4F3FF',                   badgeColor: '#6941C6' },
  viewer:    { label: 'Görüntüleyici', avatarBg: '#667085', badgeBg: 'var(--color-border-light)',  badgeColor: 'var(--color-text-muted)' },
};

const STATUS_CONFIG = {
  active:    { label: 'Aktif',          bg: 'var(--color-success-bg)', color: 'var(--color-success)' },
  invited:   { label: 'Davet Bekliyor', bg: 'var(--color-warning-bg)', color: 'var(--color-warning)' },
  suspended: { label: 'Askıya Alındı',  bg: 'var(--color-danger-bg)',  color: 'var(--color-danger)' },
};

// ---- Yardımcı fonksiyonlar ----
function getInitials(firstName, lastName, fullName) {
  const f = (firstName || '').trim();
  const l = (lastName  || '').trim();
  if (f && l) return (f[0] + l[0]).toUpperCase();
  if (f)      return f.slice(0, 2).toUpperCase();
  const full = (fullName || '').trim();
  const parts = full.split(' ').filter(Boolean);
  if (parts.length >= 2) return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
  return full.slice(0, 2).toUpperCase() || '?';
}

function formatDateTime(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('tr-TR', {
    day: 'numeric', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('tr-TR', { day: 'numeric', month: 'long', year: 'numeric' });
}

function readPref(key, fallback) {
  try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; }
}

// ---- Alt bileşenler ----
function Section({ title, children }) {
  return (
    <div style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 12, overflow: 'hidden' }}>
      <div style={{ padding: '13px 20px', borderBottom: '1px solid var(--color-border)' }}>
        <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', margin: 0 }}>
          {title}
        </p>
      </div>
      <div style={{ padding: '20px 24px', display: 'flex', flexDirection: 'column', gap: 18 }}>
        {children}
      </div>
    </div>
  );
}

function Row({ label, desc, children }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 24 }}>
      <div style={{ flex: 1 }}>
        <p style={{ fontSize: 14, fontWeight: 600, color: 'var(--color-text-primary)', margin: 0, marginBottom: desc ? 2 : 0 }}>{label}</p>
        {desc && <p style={{ fontSize: 12, color: 'var(--color-text-muted)', margin: 0 }}>{desc}</p>}
      </div>
      <div style={{ flexShrink: 0 }}>{children}</div>
    </div>
  );
}

function Toggle({ value, onChange }) {
  return (
    <button
      type="button"
      onClick={() => onChange(!value)}
      style={{ width: 44, height: 24, borderRadius: 12, border: 'none', background: value ? 'var(--color-brand)' : 'var(--color-border)', cursor: 'pointer', position: 'relative', transition: 'background 0.2s', padding: 0, flexShrink: 0 }}
    >
      <span style={{ position: 'absolute', top: 3, left: value ? 23 : 3, width: 18, height: 18, borderRadius: '50%', background: '#fff', transition: 'left 0.2s', boxShadow: '0 1px 4px rgba(0,0,0,0.2)' }} />
    </button>
  );
}

function Select({ value, onChange, options }) {
  return (
    <select
      value={value}
      onChange={e => onChange(e.target.value)}
      style={{
        padding: '7px 30px 7px 12px', borderRadius: 8, border: '1px solid var(--color-border)', fontSize: 13,
        background: 'var(--color-bg-page)', color: 'var(--color-text-primary)', cursor: 'pointer',
        outline: 'none', appearance: 'none', fontFamily: 'inherit',
        backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'12\' viewBox=\'0 0 12 12\'%3E%3Cpath fill=\'%23667085\' d=\'M6 8L1 3h10z\'/%3E%3C/svg%3E")',
        backgroundRepeat: 'no-repeat', backgroundPosition: 'right 10px center',
      }}
    >
      {options.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
    </select>
  );
}

function EyeToggle({ show, onToggle }) {
  return (
    <button type="button" onClick={onToggle} style={{ position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)', padding: 2, display: 'flex', alignItems: 'center' }} aria-label={show ? 'Gizle' : 'Göster'}>
      {show ? (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 12 C6 7 18 7 22 12"/><path d="M2 12 C6 17 18 17 22 12"/>
          <circle cx="12" cy="12" r="2.5"/>
          <line x1="8.5" y1="9.5" x2="7.5" y2="7"/><line x1="12" y1="8.5" x2="12" y2="6"/><line x1="15.5" y1="9.5" x2="16.5" y2="7"/>
        </svg>
      ) : (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
          <path d="M2 12 C6 7 18 7 22 12"/>
          <line x1="8.5" y1="10.5" x2="7.5" y2="13.5"/><line x1="12" y1="10" x2="12" y2="13.5"/><line x1="15.5" y1="10.5" x2="16.5" y2="13.5"/>
        </svg>
      )}
    </button>
  );
}

const inputStyle = {
  width: '100%', padding: '9px 13px', borderRadius: 8, border: '1px solid var(--color-border)',
  fontSize: 13, background: 'var(--color-bg-page)', color: 'var(--color-text-primary)',
  outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit',
};

// ---- Ana bileşen ----
export default function GeneralSettings() {
  const { user, updateUser } = useAuth();

  const [meData, setMeData] = useState(null);

  const [form, setForm] = useState({ firstName: '', lastName: '', phone: '', jobTitle: '' });
  const originalRef = useRef({ firstName: '', lastName: '', phone: '', jobTitle: '' });
  const [formSaving, setFormSaving] = useState(false);

  const [darkMode, setDarkMode]         = useState(() => localStorage.getItem('darkMode') === 'true');
  const [defaultRange, setDefaultRange] = useState(() => readPref('defaultRange', '30'));

  const [notifRoas,   setNotifRoas]   = useState(() => readPref('notif_roas_alert',    'true') === 'true');
  const [notifImport, setNotifImport] = useState(() => readPref('notif_import_result', 'true') === 'true');

  const [pwForm, setPwForm]   = useState({ current: '', next: '', confirm: '' });
  const [pwShow, setPwShow]   = useState({ current: false, next: false, confirm: false });
  const [pwSaving, setPwSaving] = useState(false);
  const [pwErr, setPwErr]     = useState('');

  const [toast, setToast] = useState({ msg: '', type: 'success' });

  useEffect(() => {
    getMe().then(res => {
      const u = res.data?.data?.user;
      if (!u) return;
      setMeData(u);
      const nameParts = (u.full_name || '').trim().split(' ');
      const initial = {
        firstName: u.first_name || nameParts[0] || '',
        lastName:  u.last_name  || nameParts.slice(1).join(' ') || '',
        phone:     u.phone      || '',
        jobTitle:  u.job_title  || '',
      };
      setForm(initial);
      originalRef.current = initial;
    }).catch(() => {});
  }, []);

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: '', type: 'success' }), 2800);
  };

  const hasChanges = (
    form.firstName !== originalRef.current.firstName ||
    form.lastName  !== originalRef.current.lastName  ||
    form.phone     !== originalRef.current.phone     ||
    form.jobTitle  !== originalRef.current.jobTitle
  );

  const roleConf   = ROLE_CONFIG[meData?.role || user?.role] || ROLE_CONFIG.viewer;
  const statusConf = STATUS_CONFIG[meData?.status] || STATUS_CONFIG.active;
  const initials   = getInitials(meData?.first_name, meData?.last_name, meData?.full_name || user?.fullName);

  const handleDarkMode = (val) => {
    setDarkMode(val);
    document.documentElement.classList.toggle('dark', val);
    localStorage.setItem('darkMode', String(val));
  };

  const handleNotifRoas = (val) => {
    setNotifRoas(val);
    localStorage.setItem('notif_roas_alert', String(val));
    showToast('Tercih kaydedildi');
  };

  const handleNotifImport = (val) => {
    setNotifImport(val);
    localStorage.setItem('notif_import_result', String(val));
    showToast('Tercih kaydedildi');
  };

  const handleSaveProfile = async () => {
    if (!form.firstName.trim()) { showToast('Ad boş bırakılamaz', 'error'); return; }
    setFormSaving(true);
    try {
      const res = await updateMe({
        firstName: form.firstName.trim(),
        lastName:  form.lastName.trim()  || null,
        phone:     form.phone.trim()     || null,
        jobTitle:  form.jobTitle.trim()  || null,
      });
      const updated = res.data?.data?.user;
      if (updated) {
        setMeData(updated);
        const next = {
          firstName: updated.first_name || '',
          lastName:  updated.last_name  || '',
          phone:     updated.phone      || '',
          jobTitle:  updated.job_title  || '',
        };
        setForm(next);
        originalRef.current = next;
        updateUser({ ...user, fullName: updated.full_name, full_name: updated.full_name });
      }
      showToast('Profil güncellendi');
    } catch (err) {
      showToast(err.response?.data?.error?.message || 'Kayıt başarısız', 'error');
    } finally {
      setFormSaving(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    setPwErr('');
    if (pwForm.next !== pwForm.confirm) { setPwErr('Yeni şifreler eşleşmiyor'); return; }
    if (pwForm.next.length < 6)         { setPwErr('En az 6 karakter gerekli');  return; }
    setPwSaving(true);
    try {
      await changePassword({ currentPassword: pwForm.current, newPassword: pwForm.next });
      setPwForm({ current: '', next: '', confirm: '' });
      showToast('Şifre güncellendi');
    } catch (err) {
      setPwErr(err.response?.data?.error?.message || 'Şifre güncellenemedi');
    } finally {
      setPwSaving(false);
    }
  };

  const toastBg = toast.type === 'error' ? 'var(--color-danger)' : 'var(--color-success)';

  return (
    <div style={{ position: 'relative' }}>
      {toast.msg && (
        <div style={{ position: 'fixed', top: 24, right: 24, zIndex: 2000, background: toastBg, color: '#fff', padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 600, boxShadow: '0 4px 16px rgba(0,0,0,0.15)' }}>
          {toast.msg}
        </div>
      )}

      {/* İki panel layout */}
      <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>

        {/* Sol panel — sticky profil kartı */}
        <aside style={{ width: 272, flexShrink: 0, position: 'sticky', top: 24, alignSelf: 'flex-start', display: 'flex', flexDirection: 'column', gap: 16 }}>

          {/* Profil özet kartı */}
          <div style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 12, padding: '24px 20px', display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 12 }}>
            {/* Monogram avatar */}
            <div style={{ width: 72, height: 72, borderRadius: '50%', background: roleConf.avatarBg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <span style={{ fontSize: 26, fontWeight: 700, color: '#fff', letterSpacing: 1 }}>
                {meData ? initials : '…'}
              </span>
            </div>

            {/* Ad Soyad + rol badge */}
            <div>
              <p style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-text-primary)', margin: '0 0 6px' }}>
                {meData ? (meData.full_name || user?.fullName || '—') : '…'}
              </p>
              <span style={{ fontSize: 11, fontWeight: 700, padding: '3px 10px', borderRadius: 4, background: roleConf.badgeBg, color: roleConf.badgeColor }}>
                {roleConf.label}
              </span>
            </div>

            {/* Unvan */}
            {meData?.job_title && (
              <p style={{ fontSize: 13, color: 'var(--color-text-secondary)', margin: 0 }}>{meData.job_title}</p>
            )}

            {/* E-posta */}
            <p style={{ fontSize: 12, color: 'var(--color-text-muted)', margin: 0, wordBreak: 'break-all' }}>
              {meData?.email || user?.email || '—'}
            </p>

            {/* Son giriş */}
            {meData?.last_login_at && (
              <div style={{ fontSize: 11, color: 'var(--color-text-muted)', borderTop: '1px solid var(--color-border)', paddingTop: 10, width: '100%', textAlign: 'center' }}>
                <span style={{ fontWeight: 600 }}>Son giriş</span><br />
                {formatDateTime(meData.last_login_at)}
              </div>
            )}
          </div>

          {/* Hesap özet şeridi */}
          <div style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 12, padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>Durum</span>
              {meData ? (
                <span style={{ fontSize: 11, fontWeight: 700, padding: '2px 8px', borderRadius: 4, background: statusConf.bg, color: statusConf.color }}>
                  {statusConf.label}
                </span>
              ) : <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>…</span>}
            </div>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
              <span style={{ fontSize: 12, color: 'var(--color-text-muted)' }}>Üyelik</span>
              <span style={{ fontSize: 12, color: 'var(--color-text-secondary)' }}>
                {meData ? formatDate(meData.created_at) : '…'}
              </span>
            </div>
          </div>

        </aside>

        {/* Sağ panel — formlar */}
        <div style={{ flex: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: 20 }}>

          {/* B — Kişisel Bilgiler */}
          <Section title="Kişisel Bilgiler">
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: 6 }}>Ad <span style={{ color: 'var(--color-danger)' }}>*</span></label>
                <input
                  style={inputStyle}
                  value={form.firstName}
                  onChange={e => setForm(f => ({ ...f, firstName: e.target.value }))}
                  placeholder="Adınız"
                />
              </div>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: 6 }}>Soyad</label>
                <input
                  style={inputStyle}
                  value={form.lastName}
                  onChange={e => setForm(f => ({ ...f, lastName: e.target.value }))}
                  placeholder="Soyadınız"
                />
              </div>
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: 6 }}>Unvan / Pozisyon</label>
              <input
                style={inputStyle}
                value={form.jobTitle}
                onChange={e => setForm(f => ({ ...f, jobTitle: e.target.value }))}
                placeholder="Örn: Pazarlama Müdürü"
              />
            </div>

            <div>
              <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: 6 }}>Telefon</label>
              <input
                style={inputStyle}
                value={form.phone}
                onChange={e => {
                  // Sadece rakam al, başındaki 0 varsa dahil et, max 11 hane
                  let digits = e.target.value.replace(/\D/g, '');
                  if (digits.length > 0 && digits[0] !== '0') digits = '0' + digits;
                  digits = digits.slice(0, 11);
                  // 0XXX XXX XX XX formatla
                  const p1 = digits.slice(0, 4);
                  const p2 = digits.slice(4, 7);
                  const p3 = digits.slice(7, 9);
                  const p4 = digits.slice(9, 11);
                  const formatted = [p1, p2, p3, p4].filter(Boolean).join(' ');
                  setForm(f => ({ ...f, phone: formatted }));
                }}
                placeholder="0___ ___ __ __"
                maxLength={14}
                type="tel"
              />
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
              <button
                className="btn btn-primary btn-sm"
                onClick={handleSaveProfile}
                disabled={formSaving || !hasChanges || !form.firstName.trim()}
              >
                {formSaving ? 'Kaydediliyor…' : 'Değişiklikleri Kaydet'}
              </button>
            </div>
          </Section>

          {/* C — Hesap Bilgileri */}
          <Section title="Hesap Bilgileri">
            <Row label="E-posta">
              <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>{meData?.email || user?.email || '—'}</span>
            </Row>
            <Row label="Rol">
              <span style={{ fontSize: 12, fontWeight: 700, padding: '3px 10px', borderRadius: 4, background: roleConf.badgeBg, color: roleConf.badgeColor }}>
                {roleConf.label}
              </span>
            </Row>
            <Row label="Hesap Durumu">
              {meData ? (
                <span style={{ fontSize: 12, fontWeight: 700, padding: '3px 10px', borderRadius: 4, background: statusConf.bg, color: statusConf.color }}>
                  {statusConf.label}
                </span>
              ) : (
                <span style={{ fontSize: 13, color: 'var(--color-text-muted)' }}>…</span>
              )}
            </Row>
            <Row label="Üye Tarihi">
              <span style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>
                {meData ? formatDate(meData.created_at) : '…'}
              </span>
            </Row>
          </Section>

          {/* D — Tercihler */}
          <Section title="Görünüm">
            <Row label="Karanlık Mod" desc="Düşük ışık ortamları için koyu renk teması">
              <Toggle value={darkMode} onChange={handleDarkMode} />
            </Row>
            <Row label="Varsayılan Tarih Aralığı" desc="Dashboard ilk açıldığında kaç günlük veri gösterilsin">
              <Select
                value={defaultRange}
                onChange={val => { setDefaultRange(val); localStorage.setItem('defaultRange', val); showToast('Tercih kaydedildi'); }}
                options={[
                  { value: '7',  label: 'Son 7 gün' },
                  { value: '14', label: 'Son 14 gün' },
                  { value: '30', label: 'Son 30 gün' },
                  { value: '90', label: 'Son 90 gün' },
                ]}
              />
            </Row>
          </Section>

          <Section title="Bildirim Tercihleri">
            <Row label="ROAS Uyarısı" desc="ROAS önceki güne göre %20 düştüğünde bildirim al">
              <Toggle value={notifRoas} onChange={handleNotifRoas} />
            </Row>
            <Row label="Import Sonucu" desc="Veri import tamamlandığında veya hata oluştuğunda bildirim al">
              <Toggle value={notifImport} onChange={handleNotifImport} />
            </Row>
            <p style={{ fontSize: 11, color: 'var(--color-text-muted)', margin: 0 }}>
              Tercihler bu tarayıcıda saklanır.
            </p>
          </Section>

          {/* E — Sayfa Düzeni */}
          <Section title="Sayfa Düzeni">
            <Row label="Widget Görünümleri Sıfırla" desc="Tüm sayfalarda gizlenen bölümleri tekrar göster">
              <button
                className="btn btn-secondary btn-sm"
                onClick={() => {
                  const KEYS = [
                    'dashboard_hidden_widgets',
                    'channels_hidden_widgets',
                    'campaigns_hidden_widgets',
                    'traffic_hidden_widgets',
                    'funnel_hidden_widgets',
                    'cohort_hidden_widgets',
                    'products_products_hidden_widgets',
                    'products_brands_hidden_widgets',
                    'products_pivot_hidden_widgets',
                  ];
                  KEYS.forEach(k => localStorage.removeItem(k));
                  showToast('Tüm sayfa düzenleri sıfırlandı');
                }}
              >
                Tümünü Sıfırla
              </button>
            </Row>
          </Section>

          {/* F — Şifre Değiştir */}
          <Section title="Şifre Değiştir">
            <form onSubmit={handleChangePassword} style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              <div>
                <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: 6 }}>Mevcut Şifre</label>
                <div style={{ position: 'relative' }}>
                  <input
                    style={{ ...inputStyle, paddingRight: 38 }}
                    type={pwShow.current ? 'text' : 'password'}
                    required
                    placeholder="••••••••"
                    value={pwForm.current}
                    onChange={e => { setPwForm(f => ({ ...f, current: e.target.value })); setPwErr(''); }}
                  />
                  <EyeToggle show={pwShow.current} onToggle={() => setPwShow(s => ({ ...s, current: !s.current }))} />
                </div>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: 6 }}>Yeni Şifre</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      style={{ ...inputStyle, paddingRight: 38 }}
                      type={pwShow.next ? 'text' : 'password'}
                      required
                      placeholder="En az 6 karakter"
                      value={pwForm.next}
                      onChange={e => { setPwForm(f => ({ ...f, next: e.target.value })); setPwErr(''); }}
                    />
                    <EyeToggle show={pwShow.next} onToggle={() => setPwShow(s => ({ ...s, next: !s.next }))} />
                  </div>
                </div>
                <div>
                  <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: 6 }}>Yeni Şifre (Tekrar)</label>
                  <div style={{ position: 'relative' }}>
                    <input
                      style={{ ...inputStyle, paddingRight: 38 }}
                      type={pwShow.confirm ? 'text' : 'password'}
                      required
                      placeholder="••••••••"
                      value={pwForm.confirm}
                      onChange={e => { setPwForm(f => ({ ...f, confirm: e.target.value })); setPwErr(''); }}
                    />
                    <EyeToggle show={pwShow.confirm} onToggle={() => setPwShow(s => ({ ...s, confirm: !s.confirm }))} />
                  </div>
                </div>
              </div>
              {pwErr && <p style={{ fontSize: 12, color: 'var(--color-danger)', margin: 0 }}>{pwErr}</p>}
              <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                <button type="submit" className="btn btn-primary btn-sm" disabled={pwSaving}>
                  {pwSaving ? 'Güncelleniyor…' : 'Şifreyi Güncelle'}
                </button>
              </div>
            </form>
          </Section>

        </div>
      </div>
    </div>
  );
}
