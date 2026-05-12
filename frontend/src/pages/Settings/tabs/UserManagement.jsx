import { useState, useEffect } from 'react';
import { getUsers, inviteUser, updateUserRole, deleteUser, getRoles } from '../../../services/api';

const STATUS_LABELS = { active: 'Aktif', invited: 'Davet Edildi', suspended: 'Askıya Alındı' };
const STATUS_COLORS = {
  active:    { bg: 'var(--color-success-bg)',  color: '#027A48' },
  invited:   { bg: 'var(--color-info-bg)',      color: '#175CD3' },
  suspended: { bg: 'var(--color-danger-bg)',    color: 'var(--color-danger)' },
};

const inputStyle = {
  width: '100%', padding: '9px 13px', borderRadius: 8,
  border: '1px solid var(--color-border)', fontSize: 13,
  background: 'var(--color-bg-page)', color: 'var(--color-text-primary)',
  outline: 'none', boxSizing: 'border-box', fontFamily: 'inherit',
};

const selectStyle = {
  ...inputStyle,
  cursor: 'pointer',
  appearance: 'none',
  backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'12\' height=\'12\' viewBox=\'0 0 12 12\'%3E%3Cpath fill=\'%23667085\' d=\'M6 8L1 3h10z\'/%3E%3C/svg%3E")',
  backgroundRepeat: 'no-repeat',
  backgroundPosition: 'right 10px center',
  paddingRight: 30,
};

function FieldLabel({ children, required }) {
  return (
    <label style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-secondary)', display: 'block', marginBottom: 6 }}>
      {children} {required && <span style={{ color: 'var(--color-danger)' }}>*</span>}
    </label>
  );
}

function InviteModal({ onClose, onSuccess, roles }) {
  const [form, setForm]         = useState({ email: '', fullName: '', role: 'viewer' });
  const [step, setStep]         = useState('form'); // 'form' | 'confirm'
  const [loading, setLoading]   = useState(false);
  const [err, setErr]           = useState('');

  const set = (k, v) => { setForm(f => ({ ...f, [k]: v })); setErr(''); };

  const handleFormSubmit = (e) => {
    e.preventDefault();
    setStep('confirm');
  };

  const handleConfirm = async () => {
    setLoading(true);
    try {
      await inviteUser(form);
      onSuccess();
      onClose();
    } catch (error) {
      setErr(error.response?.data?.error?.message || 'Davet gönderilemedi.');
      setStep('form');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{ position: 'fixed', inset: 0, background: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'center', justifyContent: 'center', zIndex: 1000 }}
      onClick={e => e.target === e.currentTarget && onClose()}
    >
      <div style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 14, padding: 28, width: 440, display: 'flex', flexDirection: 'column', gap: 18 }}>

        {step === 'form' ? (
          <>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-text-primary)', margin: 0 }}>
              Kullanıcı Davet Et
            </h3>

            <form onSubmit={handleFormSubmit} style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
              <div>
                <FieldLabel required>Ad Soyad</FieldLabel>
                <input style={inputStyle} type="text" required placeholder="örn. Ayşe Kaya"
                  value={form.fullName} onChange={e => set('fullName', e.target.value)} />
              </div>
              <div>
                <FieldLabel required>E-posta</FieldLabel>
                <input style={inputStyle} type="email" required placeholder="ornek@sporthink.com"
                  value={form.email} onChange={e => set('email', e.target.value)} />
              </div>
              <div>
                <FieldLabel required>Rol</FieldLabel>
                <select style={selectStyle} value={form.role} onChange={e => set('role', e.target.value)}>
                  {roles.map(r => (
                    <option key={r.name} value={r.name}>{r.display_name}</option>
                  ))}
                </select>
              </div>

              {err && <p style={{ fontSize: 12, color: 'var(--color-danger)', margin: 0 }}>{err}</p>}

              <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end', marginTop: 4 }}>
                <button type="button" onClick={onClose}
                  style={{ padding: '8px 18px', borderRadius: 8, fontSize: 13, fontWeight: 600, border: '1px solid var(--color-border)', background: 'transparent', color: 'var(--color-text-secondary)', cursor: 'pointer', fontFamily: 'inherit' }}>
                  İptal
                </button>
                <button type="submit" className="btn btn-primary btn-sm">
                  Devam →
                </button>
              </div>
            </form>
          </>
        ) : (
          <>
            <h3 style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-text-primary)', margin: 0 }}>
              Daveti Onayla
            </h3>

            <p style={{ fontSize: 14, color: 'var(--color-text-secondary)', margin: 0, lineHeight: 1.6 }}>
              Aşağıdaki adrese aktivasyon e-postası gönderilecek. Lütfen kontrol edin.
            </p>

            <div style={{ background: 'var(--color-bg-page)', border: '1px solid var(--color-border)', borderRadius: 10, padding: '16px 20px', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div>
                <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>E-posta Adresi</p>
                <p style={{ fontSize: 14, fontWeight: 700, color: 'var(--color-text-primary)' }}>{form.email}</p>
              </div>
              <div style={{ display: 'flex', gap: 24 }}>
                <div>
                  <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Ad Soyad</p>
                  <p style={{ fontSize: 13, color: 'var(--color-text-primary)' }}>{form.fullName}</p>
                </div>
                <div>
                  <p style={{ fontSize: 11, fontWeight: 700, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 4 }}>Yetki</p>
                  <p style={{ fontSize: 13, color: 'var(--color-text-primary)' }}>{roles.find(r => r.name === form.role)?.display_name || form.role}</p>
                </div>
              </div>
            </div>

            <div style={{ background: 'var(--color-warning-bg)', border: '1px solid #FEC84B', borderRadius: 8, padding: '10px 14px' }}>
              <p style={{ fontSize: 12, color: '#B54708', margin: 0, lineHeight: 1.6 }}>
                E-posta adresi yanlışsa geri dönüp düzeltin. Yanlış adrese gönderilen davetler geri alınamaz.
              </p>
            </div>

            {err && <p style={{ fontSize: 12, color: 'var(--color-danger)', margin: 0 }}>{err}</p>}

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button onClick={() => setStep('form')}
                style={{ padding: '8px 18px', borderRadius: 8, fontSize: 13, fontWeight: 600, border: '1px solid var(--color-border)', background: 'transparent', color: 'var(--color-text-secondary)', cursor: 'pointer', fontFamily: 'inherit' }}>
                ← Geri
              </button>
              <button onClick={handleConfirm} className="btn btn-primary btn-sm" disabled={loading}>
                {loading ? 'Gönderiliyor…' : 'Evet, Gönder'}
              </button>
            </div>
          </>
        )}

      </div>
    </div>
  );
}

function UserRow({ user, onStatusChange, onRoleChange, onDelete, roles }) {
  const [confirmDelete, setConfirmDelete]   = useState(false);
  const [confirmStatus, setConfirmStatus]   = useState(false);
  const [deleting, setDeleting]             = useState(false);
  const [togglingStatus, setTogglingStatus] = useState(false);

  const nextStatus      = user.status === 'active' ? 'suspended' : 'active';
  const nextStatusLabel = nextStatus === 'suspended' ? 'Askıya Al' : 'Aktifleştir';
  const nextStatusColor = nextStatus === 'suspended' ? 'var(--color-danger)' : '#027A48';

  const handleDelete = async () => {
    setDeleting(true);
    try { await onDelete(user.id); } catch (_) {}
    setDeleting(false);
  };

  const handleToggleStatus = async () => {
    setTogglingStatus(true);
    try { await onStatusChange(user.id, user.status); } catch (_) {}
    setTogglingStatus(false);
    setConfirmStatus(false);
  };

  return (
    <tr style={{ borderBottom: '1px solid var(--color-border)' }}>
      <td style={{ padding: '14px 20px' }}>
        <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--color-text-primary)' }}>{user.full_name}</div>
        <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', marginTop: 2 }}>{user.email}</div>
      </td>
      <td style={{ padding: '14px 20px' }}>
        <select
          value={user.role}
          onChange={e => onRoleChange(user.id, e.target.value)}
          style={{
            padding: '5px 26px 5px 9px', borderRadius: 6, border: '1px solid var(--color-border)',
            fontSize: 12, background: 'var(--color-bg-page)', color: 'var(--color-text-primary)',
            outline: 'none', cursor: 'pointer', appearance: 'none', fontFamily: 'inherit',
            backgroundImage: 'url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'10\' height=\'10\' viewBox=\'0 0 12 12\'%3E%3Cpath fill=\'%23667085\' d=\'M6 8L1 3h10z\'/%3E%3C/svg%3E")',
            backgroundRepeat: 'no-repeat', backgroundPosition: 'right 7px center',
          }}
        >
          {roles.map(r => (
            <option key={r.name} value={r.name}>{r.display_name}</option>
          ))}
        </select>
      </td>
      <td style={{ padding: '14px 20px' }}>
        <span style={{
          padding: '3px 10px', borderRadius: 12, fontSize: 11, fontWeight: 600,
          background: STATUS_COLORS[user.status]?.bg || 'var(--color-border-light)',
          color: STATUS_COLORS[user.status]?.color || 'var(--color-text-secondary)',
        }}>
          {STATUS_LABELS[user.status] || user.status}
        </span>
      </td>
      <td style={{ padding: '14px 20px', fontSize: 12, color: 'var(--color-text-secondary)' }}>
        {user.last_login_at ? new Date(user.last_login_at).toLocaleString('tr-TR') : 'Hiç girmedi'}
      </td>
      <td style={{ padding: '14px 20px', textAlign: 'right' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
          {confirmStatus ? (
            <>
              <button onClick={() => setConfirmStatus(false)}
                style={{ padding: '4px 10px', borderRadius: 6, fontSize: 12, fontWeight: 500, border: '1px solid var(--color-border)', background: 'transparent', color: 'var(--color-text-secondary)', cursor: 'pointer', fontFamily: 'inherit' }}>
                Hayır
              </button>
              <button onClick={handleToggleStatus} disabled={togglingStatus}
                style={{ padding: '4px 10px', borderRadius: 6, fontSize: 12, fontWeight: 600, border: 'none', background: nextStatus === 'suspended' ? 'var(--color-danger)' : 'var(--color-success)', color: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
                {togglingStatus ? '…' : 'Evet'}
              </button>
            </>
          ) : (
            <button onClick={() => setConfirmStatus(true)}
              style={{ padding: '4px 10px', borderRadius: 6, fontSize: 12, fontWeight: 500, border: '1px solid var(--color-border)', background: 'transparent', color: nextStatusColor, cursor: 'pointer', fontFamily: 'inherit' }}>
              {nextStatusLabel}
            </button>
          )}
          {confirmDelete ? (
            <>
              <button onClick={() => setConfirmDelete(false)}
                style={{ padding: '4px 10px', borderRadius: 6, fontSize: 12, fontWeight: 500, border: '1px solid var(--color-border)', background: 'transparent', color: 'var(--color-text-secondary)', cursor: 'pointer', fontFamily: 'inherit' }}>
                Hayır
              </button>
              <button onClick={handleDelete} disabled={deleting}
                style={{ padding: '4px 10px', borderRadius: 6, fontSize: 12, fontWeight: 600, border: 'none', background: 'var(--color-danger)', color: '#fff', cursor: 'pointer', fontFamily: 'inherit' }}>
                {deleting ? '…' : 'Sil'}
              </button>
            </>
          ) : (
            <button onClick={() => setConfirmDelete(true)}
              style={{ padding: '4px 10px', borderRadius: 6, fontSize: 12, fontWeight: 500, border: '1px solid var(--color-border)', background: 'transparent', color: 'var(--color-danger)', cursor: 'pointer', fontFamily: 'inherit' }}>
              Sil
            </button>
          )}
        </div>
      </td>
    </tr>
  );
}

export default function UserManagement() {
  const [users, setUsers]               = useState([]);
  const [roles, setRoles]               = useState([]);
  const [loading, setLoading]           = useState(true);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [toast, setToast]               = useState({ msg: '', type: 'success' });

  const showToast = (msg, type = 'success') => {
    setToast({ msg, type });
    setTimeout(() => setToast({ msg: '', type: 'success' }), 2500);
  };

  const fetchUsers = async () => {
    setLoading(true);
    try {
      const res = await getUsers({ limit: 100 });
      setUsers(res.data?.data?.rows || []);
    } catch (_) {
      showToast('Kullanıcılar yüklenirken hata oluştu.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchRoles = async () => {
    try {
      const res = await getRoles();
      setRoles(res.data?.data?.roles || []);
    } catch (_) {}
  };

  useEffect(() => { 
    fetchUsers(); 
    fetchRoles();
  }, []);

  const handleRoleChange = async (id, newRole) => {
    try {
      await updateUserRole(id, { role: newRole });
      setUsers(prev => prev.map(u => u.id === id ? { ...u, role: newRole } : u));
      showToast('Rol güncellendi');
    } catch (err) {
      showToast(err.response?.data?.error?.message || 'Rol güncellenemedi.', 'error');
    }
  };

  const handleStatusChange = async (id, currentStatus) => {
    const newStatus = currentStatus === 'active' ? 'suspended' : 'active';
    try {
      await updateUserRole(id, { status: newStatus });
      setUsers(prev => prev.map(u => u.id === id ? { ...u, status: newStatus } : u));
      showToast(newStatus === 'suspended' ? 'Kullanıcı askıya alındı' : 'Kullanıcı aktifleştirildi');
    } catch (err) {
      showToast(err.response?.data?.error?.message || 'Durum güncellenemedi.', 'error');
    }
  };

  const handleDelete = async (id) => {
    try {
      await deleteUser(id);
      setUsers(prev => prev.filter(u => u.id !== id));
      showToast('Kullanıcı silindi');
    } catch (err) {
      showToast(err.response?.data?.error?.message || 'Kullanıcı silinemedi.', 'error');
    }
  };

  return (
    <div style={{ position: 'relative' }}>
      {toast.msg && (
        <div style={{ position: 'fixed', top: 24, right: 24, zIndex: 2000, background: toast.type === 'error' ? 'var(--color-danger)' : 'var(--color-success)', color: '#fff', padding: '10px 20px', borderRadius: 8, fontSize: 13, fontWeight: 600, boxShadow: '0 4px 16px rgba(0,0,0,0.15)' }}>
          {toast.msg}
        </div>
      )}

      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 20 }}>
        <div>
          <p style={{ fontSize: 15, fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 4 }}>Sistem Kullanıcıları</p>
          <p style={{ fontSize: 13, color: 'var(--color-text-secondary)' }}>Erişim yetkilerini ve kullanıcı durumlarını yönetin.</p>
        </div>
        <button className="btn btn-primary btn-sm" onClick={() => setShowInviteModal(true)}>
          + Kullanıcı Davet Et
        </button>
      </div>

      {loading && users.length === 0 ? (
        <div style={{ padding: '40px 20px', textAlign: 'center', color: 'var(--color-text-muted)', fontSize: 13 }}>Yükleniyor…</div>
      ) : (
        <div style={{ background: 'var(--color-bg-card)', border: '1px solid var(--color-border)', borderRadius: 12, overflow: 'hidden' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left' }}>
            <thead>
              <tr style={{ background: 'var(--color-bg-page)', borderBottom: '1px solid var(--color-border)' }}>
                {['Kullanıcı', 'Rol', 'Durum', 'Son Giriş', 'İşlemler'].map((h, i) => (
                  <th key={h} style={{ padding: '11px 20px', fontSize: 11, color: 'var(--color-text-muted)', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.4px', textAlign: i === 4 ? 'right' : 'left' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {users.map(u => (
                <UserRow key={u.id} user={u}
                  roles={roles}
                  onRoleChange={handleRoleChange}
                  onStatusChange={handleStatusChange}
                  onDelete={handleDelete}
                />
              ))}
              {users.length === 0 && (
                <tr><td colSpan={5} style={{ padding: 32, textAlign: 'center', color: 'var(--color-text-muted)', fontSize: 13 }}>Henüz kullanıcı bulunmuyor.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      )}

      {showInviteModal && (
        <InviteModal
          roles={roles}
          onClose={() => setShowInviteModal(false)}
          onSuccess={() => { fetchUsers(); showToast('Davet e-postası gönderildi'); }}
        />
      )}
    </div>
  );
}
