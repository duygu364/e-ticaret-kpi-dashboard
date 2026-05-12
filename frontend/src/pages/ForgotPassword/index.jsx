import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { forgotPassword } from '../../services/api';
import logoDark from '../../assets/logo/sporthink-logo-white.png';
import logoLight from '../../assets/logo/sporthink-logo-black.png';
const logo = localStorage.getItem('darkMode') === 'true' ? logoDark : logoLight;

export default function ForgotPassword() {
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [successMsg, setSuccessMsg] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    setSuccessMsg('');
    try {
      const res = await forgotPassword(email);
      setSuccessMsg(res.data?.data?.message || 'Şifre sıfırlama linki e-posta adresinize gönderildi.');
    } catch (err) {
      setError(err.response?.data?.error?.message || 'Bir hata oluştu. Lütfen tekrar deneyin.');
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
          <h2 style={{ fontSize: 20, color: 'var(--color-text-primary)', marginBottom: 8, fontWeight: 600 }}>Şifremi Unuttum</h2>
          <p style={{ fontSize: 14, color: 'var(--color-text-secondary)' }}>
            Hesabınıza ait e-posta adresini girin, size bir sıfırlama linki gönderelim.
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
            }}>{error}</div>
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
            }}>{successMsg}</div>
          )}

          <div style={{ marginBottom: 24 }}>
            <label style={{ display: 'block', fontSize: 13, fontWeight: 500, color: 'var(--color-text-secondary)', marginBottom: 8 }}>
              E-posta
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
              placeholder="ornek@sporthink.com"
              style={{
                width: '100%',
                padding: '10px 14px',
                background: 'var(--color-bg-page)',
                border: '1px solid var(--color-border)',
                borderRadius: 8,
                color: 'var(--color-text-primary)',
                fontSize: 14,
                outline: 'none',
                fontFamily: 'inherit',
              }}
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            style={{
              width: '100%',
              padding: '11px',
              background: loading ? 'var(--color-text-muted)' : 'var(--color-brand)',
              color: '#fff',
              border: 'none',
              borderRadius: 8,
              fontSize: 14,
              fontWeight: 600,
              cursor: loading ? 'not-allowed' : 'pointer',
              transition: 'background 0.2s',
              fontFamily: 'inherit',
              marginBottom: 16
            }}
            onMouseEnter={(e) => { if (!loading) e.target.style.background = 'var(--color-brand-hover)'; }}
            onMouseLeave={(e) => { if (!loading) e.target.style.background = 'var(--color-brand)'; }}
          >
            {loading ? 'Gönderiliyor...' : 'Sıfırlama Linki Gönder'}
          </button>

          <div style={{ textAlign: 'center' }}>
            <button
              type="button"
              onClick={() => navigate('/login')}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--color-text-secondary)',
                fontSize: 13,
                cursor: 'pointer',
                fontWeight: 500
              }}
            >
              Giriş ekranına dön
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
