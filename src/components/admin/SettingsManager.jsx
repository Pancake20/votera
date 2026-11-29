import { useState } from 'react';
import { Calculator, KeyRound, ShieldCheck } from 'lucide-react';
import { api, rupiah } from '../../api.js';
import { useToast } from '../Toast.jsx';

export default function SettingsManager() {
  const toast = useToast();
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [gross, setGross] = useState(1000000);
  const [share, setShare] = useState(30);

  const changePassword = async (event) => {
    event.preventDefault();
    if (newPassword !== confirmPassword) {
      toast('Konfirmasi kata sandi tidak cocok.', 'error');
      return;
    }
    setBusy(true);
    try {
      await api.admin.put('/admin/password', { current_password: currentPassword, new_password: newPassword });
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      toast('Kata sandi admin berhasil diubah.');
    } catch (err) {
      toast(err.message, 'error');
    } finally {
      setBusy(false);
    }
  };

  const app = Math.round((Number(gross) || 0) * Number(share) / 100);

  return (
    <div className="admin-grid">
      <section className="admin-panel">
        <div className="admin-panel-head"><h2>Kalkulator bagi hasil</h2><span className="hint">Simulasi pembagian pendapatan event</span></div>
        <div className="field">
          <label htmlFor="calc-gross">Total pendapatan (Rp)</label>
          <input id="calc-gross" type="number" min="0" value={gross} onChange={(e) => setGross(e.target.value)} />
        </div>
        <div className="field">
          <label htmlFor="calc-share">Bagian penyedia app (%): {share}%</label>
          <input id="calc-share" type="range" min="0" max="100" value={share} onChange={(e) => setShare(Number(e.target.value))} />
        </div>
        <div className="share-bar" style={{ height: 14 }} role="img" aria-label={`App ${share} persen, penyelenggara ${100 - share} persen`}>
          <span style={{ width: `${share}%` }} />
          <span style={{ width: `${100 - share}%` }} />
        </div>
        <div className="metric-row" style={{ marginTop: '1.2rem', marginBottom: 0 }}>
          <div className="metric"><strong>{rupiah(app)}</strong><span>Bagian app</span></div>
          <div className="metric"><strong>{rupiah((Number(gross) || 0) - app)}</strong><span>Bagian EO</span></div>
          <div className="metric"><strong>{share}% / {100 - share}%</strong><span>Rasio</span></div>
        </div>
        <p className="hint" style={{ marginTop: '1rem', display: 'flex', gap: '0.4rem', alignItems: 'center' }}>
          <Calculator size={14} aria-hidden="true" /> Perhitungan aktual mengikuti rasio yang tersimpan di setiap event.
        </p>
      </section>

      <section className="admin-panel">
        <div className="admin-panel-head"><h2>Keamanan akun</h2><ShieldCheck size={18} style={{ color: 'var(--mint)' }} aria-hidden="true" /></div>
        <form onSubmit={changePassword}>
          <div className="field"><label htmlFor="current-password">Kata sandi saat ini</label><input id="current-password" type="password" autoComplete="current-password" value={currentPassword} onChange={(e) => setCurrentPassword(e.target.value)} required /></div>
          <div className="field"><label htmlFor="new-password">Kata sandi baru</label><input id="new-password" type="password" autoComplete="new-password" minLength={6} value={newPassword} onChange={(e) => setNewPassword(e.target.value)} required /></div>
          <div className="field"><label htmlFor="confirm-password">Ulangi kata sandi baru</label><input id="confirm-password" type="password" autoComplete="new-password" minLength={6} value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} required /></div>
          <button type="submit" className="btn btn-primary btn-sm" disabled={busy}><KeyRound size={15} aria-hidden="true" /> {busy ? 'Menyimpan...' : 'Ubah kata sandi'}</button>
        </form>
        <div className="login-hint" style={{ marginTop: '1.2rem' }}>
          Endpoint <code>/api/admin/*</code> dilindungi JWT berlaku 7 hari. Simpan token dengan aman dan jangan bagikan kata sandi admin.
        </div>
      </section>
    </div>
  );
}
