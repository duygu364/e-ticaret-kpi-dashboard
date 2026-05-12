import NotificationDropdown from './NotificationDropdown';

export default function PageWrapper({ title, subtitle, children, actions }) {
  return (
    <div style={{ minHeight: '100vh', background: 'var(--color-bg-page)', display: 'flex', flexDirection: 'column' }}>

      {/* Topbar */}
      <header className="page-topbar">
        <span className="page-topbar-title">
          {title}
          {subtitle && <span className="page-topbar-date">{subtitle}</span>}
        </span>

        <NotificationDropdown />

        {actions && (
          <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
            {actions}
          </div>
        )}
      </header>

      {/* Page content */}
      <div className="page-padding" style={{ flex: 1 }}>
        {children}
      </div>

    </div>
  );
}
