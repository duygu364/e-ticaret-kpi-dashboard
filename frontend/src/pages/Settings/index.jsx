import { useState } from 'react';
import PageWrapper from '../../components/layout/PageWrapper';
import { useAuth } from '../../contexts/AuthContext';
import GeneralSettings from './tabs/GeneralSettings';
import UserManagement from './tabs/UserManagement';
import RoleManagement from './tabs/RoleManagement';

export default function Settings() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('general');

  const isAdmin = user?.role === 'admin';

  const tabs = [
    { key: 'general', label: 'Genel Ayarlar' },
    ...(isAdmin ? [
      { key: 'users', label: 'Kullanıcı Yönetimi' },
      { key: 'roles', label: 'Rol & İzinler' },
    ] : []),
  ];

  return (
    <PageWrapper title="Ayarlar" subtitle="Sistem ve hesap tercihlerinizi yapılandırın">

      {/* Tabs Header */}
      <div style={{
        display: 'flex',
        gap: 32,
        borderBottom: '1px solid var(--color-border)',
        marginBottom: 32,
      }}>
        {tabs.map(tab => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            style={{
              background: 'none',
              border: 'none',
              padding: '0 0 12px 0',
              fontSize: 14,
              fontWeight: 600,
              color: activeTab === tab.key ? 'var(--color-brand)' : 'var(--color-text-secondary)',
              borderBottom: activeTab === tab.key ? '2px solid var(--color-brand)' : '2px solid transparent',
              cursor: 'pointer',
              transition: 'all 0.2s',
            }}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tabs Content */}
      <div style={{ minHeight: 400 }}>
        {activeTab === 'general' && <GeneralSettings />}
        {activeTab === 'users' && isAdmin && <UserManagement />}
        {activeTab === 'roles' && isAdmin && <RoleManagement />}
      </div>

    </PageWrapper>
  );
}
