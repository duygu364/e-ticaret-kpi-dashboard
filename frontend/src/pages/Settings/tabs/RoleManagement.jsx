import { useState, useEffect, useCallback } from 'react';
import { getRoles, createRole, deleteRole, updateRolePermissions } from '../../../services/api';

const PAGES = [
  { key: 'dashboard',  label: 'Dashboard',         group: 'Analitik' },
  { key: 'channels',   label: 'Kanallar',           group: 'Analitik' },
  { key: 'campaigns',  label: 'Kampanyalar',        group: 'Analitik' },
  { key: 'products',   label: 'Ürünler',            group: 'Analitik' },
  { key: 'traffic',    label: 'Trafik',             group: 'Analitik' },
  { key: 'funnel',     label: 'Dönüşüm Hunisi',    group: 'Analitik' },
  { key: 'cohort',     label: 'Müşteri Sadakati',  group: 'Analitik' },
  { key: 'import',     label: 'Import',             group: 'Araçlar'  },
  { key: 'segments',   label: 'Segmentler',         group: 'Araçlar'  },
  { key: 'views',      label: 'Görünümler',         group: 'Araçlar'  },
  { key: 'export',     label: 'Export',             group: 'Araçlar'  },
  { key: 'logs',       label: 'Loglar',             group: 'Sistem'   },
  { key: 'settings',   label: 'Ayarlar',            group: 'Sistem'   },
];

const ACTIONS = [
  { key: 'can_view',   label: 'Görüntüle' },
  { key: 'can_create', label: 'Oluştur'   },
  { key: 'can_delete', label: 'Sil'       },
  { key: 'can_export', label: 'Export'    },
];

const GROUPS = ['Analitik', 'Araçlar', 'Sistem'];

function Toggle({ checked, disabled, onChange }) {
  return (
    <button
      type="button"
      onClick={() => !disabled && onChange(!checked)}
      style={{
        width: 36, height: 20,
        borderRadius: 10,
        border: 'none',
        background: disabled ? 'var(--color-border)' : checked ? 'var(--color-brand)' : 'var(--color-border)',
        position: 'relative',
        cursor: disabled ? 'not-allowed' : 'pointer',
        transition: 'background 0.2s',
        flexShrink: 0,
        opacity: disabled ? 0.5 : 1,
      }}
      title={disabled ? 'Sistem rolü değiştirilemez' : checked ? 'Kapat' : 'Aç'}
    >
      <span style={{
        position: 'absolute',
        top: 2, left: checked ? 18 : 2,
        width: 16, height: 16,
        borderRadius: '50%',
        background: '#fff',
        transition: 'left 0.2s',
        boxShadow: '0 1px 3px rgba(0,0,0,0.2)',
      }} />
    </button>
  );
}

export default function RoleManagement() {
  const [roles, setRoles] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [permissions, setPermissions] = useState({});
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [newRoleModal, setNewRoleModal] = useState(false);
  const [newRoleName, setNewRoleName] = useState('');
  const [newRoleDisplay, setNewRoleDisplay] = useState('');
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState('');

  const fetchRoles = useCallback(async () => {
    setLoading(true);
    try {
      const res = await getRoles();
      const list = res.data?.data?.roles || [];
      setRoles(list);
      if (list.length > 0 && !selectedId) {
        const firstCustom = list.find(r => !r.is_system) || list[0];
        setSelectedId(firstCustom.id);
      }
    } catch {
      setError('Roller yüklenemedi.');
    } finally {
      setLoading(false);
    }
  }, [selectedId]);

  useEffect(() => { fetchRoles(); }, []);

  useEffect(() => {
    if (!selectedId) return;
    const role = roles.find(r => r.id === selectedId);
    if (role?.permissions) {
      setPermissions(role.permissions);
    }
  }, [selectedId, roles]);

  const handleToggle = (pageKey, actionKey, value) => {
    setPermissions(prev => ({
      ...prev,
      [pageKey]: {
        ...(prev[pageKey] || {}),
        [actionKey]: value,
        // can_view zorunlu: diğer izinler açılınca otomatik aç
        ...(actionKey !== 'can_view' && value ? { can_view: true } : {}),
      },
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setError('');
    try {
      await updateRolePermissions(selectedId, permissions);
    } catch (e) {
      setError(e.response?.data?.error?.message || 'Kaydedilemedi.');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (roleId) => {
    if (!window.confirm('Bu rolü silmek istediğinize emin misiniz?')) return;
    try {
      await deleteRole(roleId);
      setSelectedId(null);
      fetchRoles();
    } catch (e) {
      setError(e.response?.data?.error?.message || 'Silinemedi.');
    }
  };

  const handleCreateRole = async () => {
    setCreateError('');
    if (!newRoleName.trim() || !newRoleDisplay.trim()) {
      setCreateError('Tüm alanlar zorunludur.');
      return;
    }
    if (!/^[a-z_]+$/.test(newRoleName)) {
      setCreateError('Sistem adı yalnızca küçük harf ve alt çizgi içerebilir.');
      return;
    }
    setCreating(true);
    try {
      const res = await createRole({ name: newRoleName, display_name: newRoleDisplay });
      setNewRoleModal(false);
      setNewRoleName('');
      setNewRoleDisplay('');
      await fetchRoles();
      setSelectedId(res.data.data.id);
    } catch (e) {
      setCreateError(e.response?.data?.error?.message || 'Oluşturulamadı.');
    } finally {
      setCreating(false);
    }
  };

  const selectedRole = roles.find(r => r.id === selectedId);
  const isSystem = selectedRole?.is_system;

  if (loading) {
    return <div style={{ color: 'var(--color-text-muted)', fontSize: 14 }}>Yükleniyor...</div>;
  }

  return (
    <div>

      {/* Nasıl çalışır */}
      <div style={{
        background: 'var(--color-bg-card)',
        border: '1px solid var(--color-border)',
        borderRadius: 10,
        padding: '16px 20px',
        marginBottom: 24,
      }}>
        <div style={{ fontSize: 13, fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 10 }}>
          Rol sistemi nasıl çalışır?
        </div>
        <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap' }}>
          {[
            {
              title: 'Admin',
              desc: 'Sistem rolü — tüm sayfalara tam erişim. Değiştirilemez.',
              color: 'var(--color-brand)',
            },
            {
              title: 'Viewer',
              desc: 'Sistem rolü — yalnızca analitik sayfalarını görüntüleyebilir (Dashboard, Kanallar, vb.). Araçlara ve sistem sayfalarına erişemez.',
              color: 'var(--color-warning)',
            },
            {
              title: 'Pazarlama (örnek)',
              desc: 'Özel rol — analitik sayfaları + Import, Export ve Segmentler\'e erişim. Loglar ve Ayarlar göremez.',
              color: 'var(--color-success)',
            },
            {
              title: 'E-ticaret (örnek)',
              desc: 'Özel rol — Ürünler, Kampanyalar ve Export\'a odaklanır. İzinler admin tarafından özelleştirilebilir.',
              color: '#7A5AF8',
            },
          ].map(item => (
            <div key={item.title} style={{ display: 'flex', gap: 10, alignItems: 'flex-start', minWidth: 200, flex: 1 }}>
              <div style={{
                width: 8, height: 8, borderRadius: '50%',
                background: item.color, flexShrink: 0, marginTop: 5,
              }} />
              <div>
                <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--color-text-primary)', marginBottom: 2 }}>
                  {item.title}
                </div>
                <div style={{ fontSize: 12, color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
                  {item.desc}
                </div>
              </div>
            </div>
          ))}
        </div>
        <div style={{
          marginTop: 14,
          paddingTop: 14,
          borderTop: '1px solid var(--color-border-light)',
          fontSize: 12,
          color: 'var(--color-text-muted)',
        }}>
          İzin değişikliği kullanıcının bir sonraki girişinde geçerli olur.
          Bir kullanıcının rolünü değiştirmek için <strong>Kullanıcı Yönetimi</strong> sekmesini kullanın.
        </div>
      </div>

    <div style={{ display: 'flex', gap: 24, alignItems: 'flex-start' }}>

      {/* Sol panel — rol listesi */}
      <div style={{
        width: 220, flexShrink: 0,
        background: 'var(--color-bg-card)',
        border: '1px solid var(--color-border)',
        borderRadius: 10,
        overflow: 'hidden',
      }}>
        <div style={{
          padding: '14px 16px',
          borderBottom: '1px solid var(--color-border)',
          fontSize: 12, fontWeight: 600,
          color: 'var(--color-text-muted)',
          letterSpacing: '0.06em',
          textTransform: 'uppercase',
        }}>
          Roller
        </div>

        {roles.map(role => (
          <button
            key={role.id}
            onClick={() => setSelectedId(role.id)}
            style={{
              width: '100%',
              textAlign: 'left',
              padding: '10px 16px',
              background: selectedId === role.id ? 'var(--color-brand-light)' : 'transparent',
              border: 'none',
              borderLeft: `3px solid ${selectedId === role.id ? 'var(--color-brand)' : 'transparent'}`,
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 8,
              borderBottom: '1px solid var(--color-border-light)',
            }}
          >
            <div>
              <div style={{
                fontSize: 13,
                fontWeight: selectedId === role.id ? 600 : 400,
                color: selectedId === role.id ? 'var(--color-brand)' : 'var(--color-text-primary)',
              }}>
                {role.display_name}
              </div>
              {role.is_system && (
                <div style={{ fontSize: 10, color: 'var(--color-text-muted)', marginTop: 1 }}>Sistem rolü</div>
              )}
            </div>
            {role.is_system && (
              <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" style={{ color: 'var(--color-text-muted)', flexShrink: 0 }}>
                <rect x="3" y="11" width="18" height="11" rx="2" ry="2"/>
                <path d="M7 11V7a5 5 0 0 1 10 0v4"/>
              </svg>
            )}
          </button>
        ))}

        <div style={{ padding: '10px 12px' }}>
          <button
            onClick={() => { setNewRoleModal(true); setCreateError(''); setNewRoleName(''); setNewRoleDisplay(''); }}
            style={{
              width: '100%',
              padding: '8px',
              background: 'var(--color-bg-page)',
              border: '1px dashed var(--color-border)',
              borderRadius: 6,
              fontSize: 12,
              color: 'var(--color-text-secondary)',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
            }}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Yeni Rol
          </button>
        </div>
      </div>

      {/* Sağ panel — izin matrisi */}
      <div style={{ flex: 1, minWidth: 0 }}>
        {!selectedRole ? (
          <div style={{ color: 'var(--color-text-muted)', fontSize: 14, padding: 20 }}>Bir rol seçin.</div>
        ) : (
          <>
            {/* Rol başlık */}
            <div style={{
              display: 'flex', alignItems: 'center', justifyContent: 'space-between',
              marginBottom: 20,
            }}>
              <div>
                <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-text-primary)' }}>
                  {selectedRole.display_name}
                  {isSystem && (
                    <span style={{
                      marginLeft: 10, fontSize: 11, fontWeight: 500,
                      background: 'var(--color-bg-page)',
                      border: '1px solid var(--color-border)',
                      borderRadius: 20, padding: '2px 10px',
                      color: 'var(--color-text-muted)',
                      verticalAlign: 'middle',
                    }}>Sistem Rolü</span>
                  )}
                </div>
                {isSystem && (
                  <div style={{ fontSize: 12, color: 'var(--color-text-muted)', marginTop: 4 }}>
                    Sistem rolleri düzenlenemez. İzinler sabittir.
                  </div>
                )}
              </div>
              <div style={{ display: 'flex', gap: 8 }}>
                {!isSystem && (
                  <>
                    <button
                      onClick={() => handleDelete(selectedRole.id)}
                      style={{
                        padding: '7px 14px', borderRadius: 6,
                        border: '1px solid var(--color-border)',
                        background: 'transparent',
                        fontSize: 13, color: 'var(--color-danger)',
                        cursor: 'pointer',
                      }}
                    >
                      Rolü Sil
                    </button>
                    <button
                      onClick={handleSave}
                      disabled={saving}
                      style={{
                        padding: '7px 20px', borderRadius: 6,
                        border: 'none',
                        background: saving ? 'var(--color-text-muted)' : 'var(--color-brand)',
                        color: '#fff', fontSize: 13, fontWeight: 600,
                        cursor: saving ? 'not-allowed' : 'pointer',
                      }}
                    >
                      {saving ? 'Kaydediliyor...' : 'Kaydet'}
                    </button>
                  </>
                )}
              </div>
            </div>

            {error && (
              <div style={{
                background: 'var(--color-danger-bg)',
                border: '1px solid var(--color-brand-border)',
                borderRadius: 8, padding: '10px 14px',
                marginBottom: 16, fontSize: 13,
                color: 'var(--color-danger)',
              }}>{error}</div>
            )}

            {/* İzin matrisi */}
            <div style={{
              background: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: 10,
              overflow: 'hidden',
            }}>
              {/* Başlık satırı */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: '1fr repeat(4, 100px)',
                borderBottom: '1px solid var(--color-border)',
                background: 'var(--color-bg-page)',
              }}>
                <div style={{ padding: '10px 16px', fontSize: 11, fontWeight: 600, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                  Sayfa
                </div>
                {ACTIONS.map(a => (
                  <div key={a.key} style={{ padding: '10px 0', textAlign: 'center', fontSize: 11, fontWeight: 600, color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>
                    {a.label}
                  </div>
                ))}
              </div>

              {GROUPS.map(group => {
                const groupPages = PAGES.filter(p => p.group === group);
                return (
                  <div key={group}>
                    <div style={{
                      padding: '7px 16px',
                      fontSize: 10, fontWeight: 600,
                      color: 'var(--color-text-muted)',
                      textTransform: 'uppercase',
                      letterSpacing: '0.08em',
                      background: 'var(--color-border-light)',
                      borderTop: '1px solid var(--color-border)',
                    }}>
                      {group}
                    </div>
                    {groupPages.map((page, idx) => {
                      const pagePerm = permissions[page.key] || {};
                      return (
                        <div
                          key={page.key}
                          style={{
                            display: 'grid',
                            gridTemplateColumns: '1fr repeat(4, 100px)',
                            borderTop: idx === 0 ? 'none' : '1px solid var(--color-border-light)',
                            alignItems: 'center',
                          }}
                        >
                          <div style={{ padding: '10px 16px', fontSize: 13, color: 'var(--color-text-primary)' }}>
                            {page.label}
                          </div>
                          {ACTIONS.map(action => (
                            <div key={action.key} style={{ display: 'flex', justifyContent: 'center', padding: '10px 0' }}>
                              <Toggle
                                checked={!!pagePerm[action.key]}
                                disabled={isSystem}
                                onChange={(val) => handleToggle(page.key, action.key, val)}
                              />
                            </div>
                          ))}
                        </div>
                      );
                    })}
                  </div>
                );
              })}
            </div>
          </>
        )}
      </div>

      {/* Yeni Rol Modal */}
      {newRoleModal && (
        <div
          onClick={() => setNewRoleModal(false)}
          style={{
            position: 'fixed', inset: 0, zIndex: 200,
            background: 'rgba(0,0,0,0.4)',
            display: 'flex', alignItems: 'center', justifyContent: 'center',
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background: 'var(--color-bg-card)',
              border: '1px solid var(--color-border)',
              borderRadius: 12,
              padding: 28,
              width: 400,
              maxWidth: '90vw',
            }}
          >
            <div style={{ fontSize: 16, fontWeight: 700, color: 'var(--color-text-primary)', marginBottom: 20 }}>
              Yeni Rol Ekle
            </div>

            {createError && (
              <div style={{
                background: 'var(--color-danger-bg)',
                border: '1px solid var(--color-brand-border)',
                borderRadius: 8, padding: '8px 12px',
                marginBottom: 14, fontSize: 13,
                color: 'var(--color-danger)',
              }}>{createError}</div>
            )}

            <div style={{ marginBottom: 14 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: 6 }}>
                Görüntü Adı
              </label>
              <input
                value={newRoleDisplay}
                onChange={e => setNewRoleDisplay(e.target.value)}
                placeholder="ör. Pazarlama Uzmanı"
                style={{
                  width: '100%', padding: '9px 12px',
                  background: 'var(--color-bg-page)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 8, fontSize: 14,
                  color: 'var(--color-text-primary)',
                  fontFamily: 'inherit',
                }}
              />
            </div>

            <div style={{ marginBottom: 20 }}>
              <label style={{ display: 'block', fontSize: 12, fontWeight: 600, color: 'var(--color-text-secondary)', marginBottom: 6 }}>
                Sistem Adı
              </label>
              <input
                value={newRoleName}
                onChange={e => setNewRoleName(e.target.value.toLowerCase().replace(/[^a-z_]/g, ''))}
                placeholder="ör. pazarlama_uzman"
                style={{
                  width: '100%', padding: '9px 12px',
                  background: 'var(--color-bg-page)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 8, fontSize: 14,
                  color: 'var(--color-text-primary)',
                  fontFamily: 'inherit',
                }}
              />
              <div style={{ fontSize: 11, color: 'var(--color-text-muted)', marginTop: 5 }}>
                Yalnızca küçük harf ve alt çizgi. Sonradan değiştirilemez.
              </div>
            </div>

            <div style={{ display: 'flex', gap: 10, justifyContent: 'flex-end' }}>
              <button
                onClick={() => setNewRoleModal(false)}
                style={{
                  padding: '8px 18px', borderRadius: 8,
                  border: '1px solid var(--color-border)',
                  background: 'transparent', fontSize: 13,
                  color: 'var(--color-text-secondary)', cursor: 'pointer',
                }}
              >
                İptal
              </button>
              <button
                onClick={handleCreateRole}
                disabled={creating}
                style={{
                  padding: '8px 20px', borderRadius: 8,
                  border: 'none',
                  background: creating ? 'var(--color-text-muted)' : 'var(--color-brand)',
                  color: '#fff', fontSize: 13, fontWeight: 600,
                  cursor: creating ? 'not-allowed' : 'pointer',
                }}
              >
                {creating ? 'Oluşturuluyor...' : 'Oluştur'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
    </div>
  );
}
