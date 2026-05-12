import { NavLink, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import logoLight from '../../assets/logo/sporthink-logo-sidebar.png';
import logoDark from '../../assets/logo/sporthink-logo-sidebar-white.png';
import logoIcon from '../../assets/logo/sporthink-icon-red.png';

const FULL_W = 220;
const ICON_W = 64;

const S = (props) => (
  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...props} />
);

const icons = {
  dashboard: <S><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></S>,
  channels:  <S><line x1="3" y1="3" x2="3" y2="21"/><line x1="3" y1="7" x2="15" y2="7"/><line x1="3" y1="13" x2="21" y2="13"/><line x1="3" y1="19" x2="9" y2="19"/></S>,
  campaigns: <S><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><line x1="4" y1="22" x2="4" y2="15"/></S>,
  products:  <S><path d="M21 16V8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16z"/><polyline points="3.27 6.96 12 12.01 20.73 6.96"/><line x1="12" y1="22.08" x2="12" y2="12"/></S>,
  traffic:   <S><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></S>,
  funnel:    <S><polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3"/></S>,
  cohort:    <S><polyline points="23 4 23 10 17 10"/><polyline points="1 20 1 14 7 14"/><path d="M3.51 9a9 9 0 0 1 14.85-3.36L23 10M1 14l4.64 4.36A9 9 0 0 0 20.49 15"/></S>,
  import:    <S><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" y1="15" x2="12" y2="3"/></S>,
  segments:  <S><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></S>,
  views:     <S><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></S>,
  export:    <S><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/></S>,
  logs:      <S><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/><line x1="16" y1="13" x2="8" y2="13"/><line x1="16" y1="17" x2="8" y2="17"/></S>,
  settings:  <S><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.68 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.68a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/></S>,
};

const navSections = [
  {
    items: [
      { path: '/',          page: 'dashboard', label: 'Dashboard',        icon: icons.dashboard },
      { path: '/channels',  page: 'channels',  label: 'Kanallar',         icon: icons.channels  },
      { path: '/campaigns', page: 'campaigns', label: 'Kampanyalar',      icon: icons.campaigns },
      { path: '/products',  page: 'products',  label: 'Ürünler',          icon: icons.products  },
      { path: '/traffic',   page: 'traffic',   label: 'Trafik',           icon: icons.traffic   },
      { path: '/funnel',    page: 'funnel',    label: 'Dönüşüm Hunisi',   icon: icons.funnel    },
      { path: '/cohort',    page: 'cohort',    label: 'Müşteri Sadakati', icon: icons.cohort    },
    ],
  },
  {
    label: 'ARAÇLAR',
    items: [
      { path: '/import',   page: 'import',   label: 'Import',      icon: icons.import   },
      { path: '/segments', page: 'segments', label: 'Segmentler',  icon: icons.segments },
      { path: '/views',    page: 'views',    label: 'Görünümler',  icon: icons.views    },
      { path: '/export',   page: 'export',   label: 'Export',      icon: icons.export   },
    ],
  },
  {
    separator: true,
    items: [
      { path: '/logs',     page: 'logs',     label: 'Loglar',  icon: icons.logs     },
      { path: '/settings', page: 'settings', label: 'Ayarlar', icon: icons.settings },
    ],
  },
];

export default function Sidebar({ mobileOpen = false, onMobileClose }) {
  const { user, logout, can } = useAuth();
  const navigate = useNavigate();
  const [isDark, setIsDark] = useState(() => document.documentElement.classList.contains('dark'));
  const [collapsed, setCollapsed] = useState(() => localStorage.getItem('sidebarCollapsed') === 'true');
  const [logoutConfirm, setLogoutConfirm] = useState(false);

  useEffect(() => {
    const observer = new MutationObserver(() => {
      setIsDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    function updateSidebarWidth() {
      const w = window.innerWidth;
      if (w < 768) {
        document.documentElement.style.setProperty('--sidebar-width', '0px');
      } else if (w < 1280) {
        document.documentElement.style.setProperty('--sidebar-width', `${ICON_W}px`);
      } else {
        document.documentElement.style.setProperty('--sidebar-width', `${collapsed ? ICON_W : FULL_W}px`);
      }
    }
    updateSidebarWidth();
    window.addEventListener('resize', updateSidebarWidth);
    return () => window.removeEventListener('resize', updateSidebarWidth);
  }, [collapsed]);

  useEffect(() => {
    localStorage.setItem('sidebarCollapsed', collapsed);
  }, [collapsed]);

  const handleLogout = () => setLogoutConfirm(true);
  const handleLogoutConfirm = () => { logout(); navigate('/login'); };

  const handleNavClick = () => {
    if (window.innerWidth <= 767 && onMobileClose) {
      onMobileClose();
    }
  };

  const isMobile = typeof window !== 'undefined' && window.innerWidth <= 767;

  const toggleBtn = (
    <button
      onClick={() => setCollapsed(c => !c)}
      title={collapsed ? 'Genişlet' : 'Daralt'}
      style={{
        background: 'var(--color-bg-card)',
        border: '1px solid var(--color-border)',
        borderRadius: '50%',
        width: 22, height: 22,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
        cursor: 'pointer',
        color: 'var(--color-text-muted)',
        padding: 0,
        flexShrink: 0,
      }}
    >
      {collapsed
        ? <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="9 18 15 12 9 6"/></svg>
        : <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><polyline points="15 18 9 12 15 6"/></svg>
      }
    </button>
  );

  const navLinkStyle = ({ isActive }) => ({
    display: 'flex',
    alignItems: 'center',
    justifyContent: collapsed ? 'center' : 'flex-start',
    gap: 10,
    padding: collapsed ? '9px 0' : '7px 12px',
    borderRadius: collapsed ? 6 : 0,
    marginBottom: 1,
    textDecoration: 'none',
    fontSize: 12,
    fontWeight: isActive ? 600 : 400,
    color: isActive ? 'var(--sidebar-active-text)' : 'var(--color-text-secondary)',
    background: isActive ? 'var(--sidebar-active-bg)' : 'transparent',
    borderLeft: collapsed ? 'none' : `2px solid ${isActive ? 'var(--sidebar-accent)' : 'transparent'}`,
    transition: 'background var(--dur-fast), color var(--dur-fast), border-color var(--dur-fast)',
  });

  return (
    <aside
      className="sidebar-aside"
      style={{
        width: collapsed ? ICON_W : FULL_W,
        minHeight: '100vh',
        background: 'var(--color-bg-sidebar)',
        borderRight: '1px solid var(--color-border)',
        display: 'flex',
        flexDirection: 'column',
        position: 'fixed',
        top: 0, left: 0, bottom: 0,
        zIndex: 100,
        transition: 'width 0.2s ease, left 0.25s ease',
        overflow: 'hidden',
        ...(isMobile && {
          left: mobileOpen ? 0 : -FULL_W,
          width: FULL_W,
        }),
      }}
    >
      {/* Logo + toggle */}
      <div style={{
        padding: collapsed ? '16px 0' : '18px 16px 18px 20px',
        borderBottom: '1px solid var(--color-border)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: collapsed ? 'center' : 'space-between',
        gap: 8,
      }}>
        {collapsed
          ? <img src={logoIcon} alt="Sporthink" style={{ width: 28, height: 28, display: 'block' }} />
          : <img src={isDark ? logoDark : logoLight} alt="Sporthink" style={{ width: 136, height: 'auto', display: 'block' }} />
        }
        {!collapsed && toggleBtn}
      </div>

      {collapsed && (
        <div style={{ display: 'flex', justifyContent: 'center', padding: '8px 0 4px' }}>
          {toggleBtn}
        </div>
      )}

      {/* Nav */}
      <nav style={{ flex: 1, padding: collapsed ? '6px 8px' : '10px 10px', overflowY: 'auto' }}>
        {navSections.map((section, si) => {
          const visibleItems = section.items.filter(item => can(item.page, 'view'));
          if (visibleItems.length === 0) return null;
          return (
          <div key={si}>
            {/* Bölüm ayırıcı — çizgi */}
            {section.separator && (
              <div style={{
                height: 1,
                background: 'var(--color-border)',
                margin: collapsed ? '6px 4px' : '6px 12px',
              }} />
            )}

            {/* Bölüm başlığı — ARAÇLAR gibi */}
            {section.label && !collapsed && (
              <div style={{
                fontSize: 10,
                fontWeight: 600,
                letterSpacing: '0.08em',
                color: 'var(--color-text-muted)',
                padding: '10px 14px 4px',
                textTransform: 'uppercase',
              }}>
                {section.label}
              </div>
            )}

            {/* Collapsed modda ARAÇLAR bölümü başında ince çizgi */}
            {section.label && collapsed && (
              <div style={{
                height: 1,
                background: 'var(--color-border)',
                margin: '6px 4px',
              }} />
            )}

            {visibleItems.map(({ path, label, icon }) => (
              <NavLink
                key={path}
                to={path}
                end={path === '/'}
                title={collapsed ? label : undefined}
                className="sidebar-nav-item"
                onClick={handleNavClick}
                style={navLinkStyle}
              >
                <span style={{ flexShrink: 0, opacity: 0.85 }}>{icon}</span>
                {!collapsed && <span className="sidebar-label">{label}</span>}
              </NavLink>
            ))}
          </div>
          );
        })}
      </nav>

      {/* User info */}
      <div style={{ padding: collapsed ? '10px 8px' : '12px 10px', borderTop: '1px solid var(--color-border)' }}>
        {collapsed ? (
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <div
              title={user?.email}
              style={{
                width: 28, height: 28, borderRadius: '50%',
                background: 'var(--color-brand)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                fontSize: 11, fontWeight: 700, color: '#fff',
                cursor: 'default',
                flexShrink: 0,
              }}
            >
              {user?.email?.[0]?.toUpperCase() || 'U'}
            </div>
            {logoutConfirm ? (
              <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 3 }}>
                <button
                  onClick={handleLogoutConfirm}
                  title="Evet, çık"
                  style={{ background: 'var(--color-danger)', border: 'none', borderRadius: 4, cursor: 'pointer', color: '#fff', padding: '3px 6px', fontSize: 10, fontWeight: 600, lineHeight: 1 }}
                >
                  Çık
                </button>
                <button
                  onClick={() => setLogoutConfirm(false)}
                  title="Vazgeç"
                  style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)', padding: 2, fontSize: 11, lineHeight: 1 }}
                >
                  ✕
                </button>
              </div>
            ) : (
              <button
                onClick={handleLogout}
                title="Çıkış Yap"
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)', padding: 2 }}
              >
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
              </button>
            )}
          </div>
        ) : logoutConfirm ? (
          <div style={{ padding: '10px 12px', borderRadius: 6, background: 'var(--color-bg-page)' }}>
            <div style={{ fontSize: 11, color: 'var(--color-text-secondary)', marginBottom: 8 }}>
              Çıkış yapılsın mı?
            </div>
            <div style={{ display: 'flex', gap: 6 }}>
              <button
                onClick={() => setLogoutConfirm(false)}
                style={{ flex: 1, fontSize: 11, padding: '5px 0', background: 'none', border: '1px solid var(--color-border)', borderRadius: 4, cursor: 'pointer', color: 'var(--color-text-secondary)' }}
              >
                Vazgeç
              </button>
              <button
                onClick={handleLogoutConfirm}
                style={{ flex: 1, fontSize: 11, padding: '5px 0', background: 'var(--color-danger)', border: 'none', borderRadius: 4, cursor: 'pointer', color: '#fff', fontWeight: 600 }}
              >
                Evet, Çık
              </button>
            </div>
          </div>
        ) : (
          <div style={{
            display: 'flex', alignItems: 'center', gap: 10,
            padding: '8px 12px', borderRadius: 6,
            background: 'var(--color-bg-page)',
          }}>
            <div style={{
              width: 28, height: 28, borderRadius: '50%',
              background: 'var(--color-brand)',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontSize: 11, fontWeight: 700, color: '#fff',
              flexShrink: 0,
            }}>
              {user?.email?.[0]?.toUpperCase() || 'U'}
            </div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 12, fontWeight: 500, color: 'var(--color-text-primary)', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                {user?.email || 'Kullanıcı'}
              </div>
              <div style={{ fontSize: 11, color: 'var(--color-text-muted)', textTransform: 'capitalize' }}>{user?.role}</div>
            </div>
            <button
              onClick={handleLogout}
              title="Çıkış Yap"
              style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)', fontSize: 14, padding: 2, lineHeight: 1 }}
            >
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            </button>
          </div>
        )}
      </div>
    </aside>
  );
}
