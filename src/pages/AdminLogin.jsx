import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import { ArrowLeft, LockKeyhole } from 'lucide-react';
import { api, getToken, setToken } from '../api.js';

export default function AdminLogin() {
  const navigate = useNavigate();
  const [username, setUsername] = useState('admin');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (getToken()) return <Navigate to="/admin" replace />;

  const submit = async (event) => {
    event.preventDefault();
    setBusy(true);
    setError('');
    try {
      const result = await api.post('/admin/login', { username, password });
      setToken(result.token);
      navigate('/admin', { replace: true });
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="login-page">
      <div className="login-card">
        <span className="brand" style={{ marginBottom: '1.5rem' }}><span className="brand-mark">V</span><span>Votera</span></span>
        <span className="eyebrow">Panel pemilik aplikasi</span>
        <h1>Masuk Admin</h1>
        <p>Hanya Super Admin yang dapat mengelola event, kandidat, dan laporan keuangan.</p>
        <form onSubmit={submit}>
          <div className="field">
            <label htmlFor="username">Username</label>
            <input id="username" autoComplete="username" value={username} onChange={(e) => setUsername(e.target.value)} required />
          </div>
          <div className="field">
            <label htmlFor="password">Kata sandi</label>
            <input id="password" type="password" autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} required />
          </div>
          {error && <p role="alert" className="sandbox-note" style={{ color: '#FFD4D0', background: '#4A1F1D' }}>{error}</p>}
          <button type="submit" className="btn btn-primary btn-block" disabled={busy}>
            <LockKeyhole size={16} aria-hidden="true" /> {busy ? 'Memeriksa...' : 'Masuk panel'}
          </button>
        </form>
        <div className="login-hint">
          <strong>Akun demo:</strong> username <code>admin</code> · kata sandi <code>votera123</code>
          <br />Ubah melalui menu Pengaturan setelah masuk.
        </div>
        <Link to="/" className="btn btn-ghost btn-sm btn-block" style={{ marginTop: '1rem' }}>
          <ArrowLeft size={15} aria-hidden="true" /> Kembali ke situs publik
        </Link>
      </div>
    </main>
  );
}
