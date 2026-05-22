import { useState } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import { setupPassword } from '../../services/api';
import logoDark from '../../assets/logo/sporthink-logo-white.png';
import logoLight from '../../assets/logo/sporthink-logo-black.png';
const logo = localStorage.getItem('darkMode') === 'true' ? logoDark : logoLight;

export default function SetupPassword() {
  const { token } = useParams();
  const navigate = useNavigate();
  
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [tokenExpired, setTokenExpired] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    
    if (password !== confirmPassword) {
      setError('Şifreler eşleşmiyor.');
      return;
    }
    
    if (password.length < 6) {
      setError('Şifre en az 6 karakter olmalıdır.');
      return;
    }

    setLoading(true);
    setError('');
    setSuccessMsg('');
    
    try {
      const res = await setupPassword(token, password);
      setSuccessMsg(res.data?.data?.message || 'Şifreniz başarıyla oluşturuldu.');
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      setTimeout(() => navigate('/login'), 3000);
    } catch (err) {
      const code = err.response?.data?.error?.code;
      if (code === 'EXPIRED_TOKEN' || code === 'INVALID_TOKEN') {
        setTokenExpired(true);
      }
      setError(err.response?.data?.error?.message || 'Bir hata oluştu. Linkin süresi dolmuş olabilir.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      minHeight: '100vh',
      background: 'var(--color-bg-page)',
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
    }}>
      <div style={{ width: '100%', maxWidth: 400, padding: '0 20px' }}>

        {/* Logo */}
        <div style={{ textAlign: 'center', marginBottom: 40 }}>
          <img
            src={logo}
            alt="Sporthink"
            style={{ height: 36, width: 'auto', margin: '0 auto 20px', display: 'block' }}
          />
          <h2 style={{ fontSize: 20, color: 'var(--color-text-primary)', marginBottom: 8, fontWeight: 600 }}>Şifrenizi Belirleyin</h2>
          <p style={{ fontSize: 14, color: 'var(--color-text-secondary)' }}>
            Hesabınız için yeni ve güvenli bir şifre girin.
          </p>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} style={{
          background: 'var(--color-bg-card)',
          border: '1px solid var(--color-border)',
          borderRadius: 12,
          padding: 32,
        }}>
          {error && (
            <div style={{
              background: 'var(--color-danger-bg)',
              border: '1px solid var(--color-brand-border)',
              borderRadius: 8,
              padding: '10px 14px',
              marginBottom: 20,
              fontSize: 13,
              color: 'var(--color-danger)',
            }}>
              {error}
              {tokenExpired && (
                <div style={{ marginTop: 8 }}>
                  <Link to="/forgot-password" style={{ color: 'var(--color-brand)', fontWeight: 600, textDecoration: 'underline' }}>
                    Yeni sıfırlama linki iste →
                  </Link>
                </div>
              )}
            </div>
          )}

          {successMsg && (
            <div style={{
              background: '#ECFDF3',
              border: '1px solid #ABEFC6',
              borderRadius: 8,
              padding: '10px 14px',
              marginBottom: 20,
              fontSize: 13,
              color: '#067647',
            }}>{successMsg} Giriş sayfasına yönlendiriliyorsunuz...</div>
          )}

          <div style={{ marginBottom: 18 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--color-text-secondary)', marginBottom: 8 }}>
              Yeni Şifre
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="En az 6 karakter"
                style={{
                  width: '100%',
                  padding: '10px 40px 10px 14px',
                  background: 'var(--color-bg-page)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 8,
                  color: 'var(--color-text-primary)',
                  fontSize: 14,
                  outline: 'none',
                  fontFamily: 'inherit',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--color-text-muted)',
                  padding: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                aria-label={showPassword ? "Şifreyi Gizle" : "Şifreyi Göster"}
              >
                {showPassword ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 12 C6 7 18 7 22 12"/><path d="M2 12 C6 17 18 17 22 12"/><circle cx="12" cy="12" r="2.5"/>
                    <line x1="8.5" y1="9.5" x2="7.5" y2="7"/><line x1="12" y1="8.5" x2="12" y2="6"/><line x1="15.5" y1="9.5" x2="16.5" y2="7"/>
                  </svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 12 C6 7 18 7 22 12"/><line x1="8.5" y1="10.5" x2="7.5" y2="13.5"/><line x1="12" y1="10" x2="12" y2="13.5"/><line x1="15.5" y1="10.5" x2="16.5" y2="13.5"/>
                  </svg>
                )}
              </button>
            </div>
          </div>

          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--color-text-secondary)', marginBottom: 8 }}>
              Şifre Tekrar
            </label>
            <div style={{ position: 'relative' }}>
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                placeholder="Şifrenizi tekrar girin"
                style={{
                  width: '100%',
                  padding: '10px 40px 10px 14px',
                  background: 'var(--color-bg-page)',
                  border: '1px solid var(--color-border)',
                  borderRadius: 8,
                  color: 'var(--color-text-primary)',
                  fontSize: 14,
                  outline: 'none',
                  fontFamily: 'inherit',
                }}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: 12,
                  top: '50%',
                  transform: 'translateY(-50%)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  color: 'var(--color-text-muted)',
                  padding: 2,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {showPassword ? (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 12 C6 7 18 7 22 12"/><path d="M2 12 C6 17 18 17 22 12"/><circle cx="12" cy="12" r="2.5"/>
                    <line x1="8.5" y1="9.5" x2="7.5" y2="7"/><line x1="12" y1="8.5" x2="12" y2="6"/><line x1="15.5" y1="9.5" x2="16.5" y2="7"/>
                  </svg>
                ) : (
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M2 12 C6 7 18 7 22 12"/><line x1="8.5" y1="10.5" x2="7.5" y2="13.5"/><line x1="12" y1="10" x2="12" y2="13.5"/><line x1="15.5" y1="10.5" x2="16.5" y2="13.5"/>
                  </svg>
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={loading || !!successMsg}
            style={{
              width: '100%',
              padding: '11px',
              background: (loading || !!successMsg) ? 'var(--color-text-muted)' : 'var(--color-brand)',
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 600,
              cursor: (loading || !!successMsg) ? 'not-allowed' : 'pointer',
              transition: 'background 0.2s',
              fontFamily: 'inherit',
            }}
            onMouseEnter={(e) => { if (!loading && !successMsg) e.target.style.background = 'var(--color-brand-hover)'; }}
            onMouseLeave={(e) => { if (!loading && !successMsg) e.target.style.background = 'var(--color-brand)'; }}
          >
            {loading ? 'İşleniyor...' : 'Şifreyi Kaydet'}
          </button>
        </form>
      </div>
    </div>
  );
}
