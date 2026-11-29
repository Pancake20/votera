import { useEffect, useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import {
  CalendarRange, CircleDollarSign, Gift, LayoutDashboard,
  LogOut, MessageSquareQuote, ReceiptText, Users,
} from 'lucide-react';
import { api, clearToken, getToken } from '../api.js';
import Overview from '../components/admin/Overview.jsx';
import EventsManager from '../components/admin/EventsManager.jsx';
import CandidatesManager from '../components/admin/CandidatesManager.jsx';
import GiftTiersManager from '../components/admin/GiftTiersManager.jsx';
import ContentManager from '../components/admin/ContentManager.jsx';
import TransactionsManager from '../components/admin/TransactionsManager.jsx';
import SettingsManager from '../components/admin/SettingsManager.jsx';

const NAV = [
  { id: 'overview', label: 'Ringkasan', icon: LayoutDashboard, title: 'Ringkasan penjualan', subtitle: 'Pantau pendapatan kotor, bagi hasil, dan aktivitas voting.' },
  { id: 'events', label: 'Event', icon: CalendarRange, title: 'Manajemen event', subtitle: 'Kelola event, penyelenggara, status, dan pembagian hasil.' },
  { id: 'candidates', label: 'Kandidat', icon: Users, title: 'Manajemen kandidat', subtitle: 'Atur profil, foto, dan penanda pemenang kandidat.' },
  { id: 'gifts', label: 'Virtual Gift', icon: Gift, title: 'Paket virtual gift', subtitle: 'Tentukan harga dan vote dukungan tiap gift.' },
  { id: 'content', label: 'Konten', icon: MessageSquareQuote, title: 'Banner & penyemangat', subtitle: 'Kelola konten yang tampil di halaman beranda.' },
  { id: 'transactions', label: 'Transaksi', icon: ReceiptText, title: 'Riwayat transaksi', subtitle: 'Periksa pembayaran dan unduh laporan CSV.' },
  { id: 'settings', label: 'Pengaturan', icon: CircleDollarSign, title: 'Pengaturan aplikasi', subtitle: 'Kalkulator bagi hasil dan keamanan akun admin.' },
];

export default function Admin() {
  const navigate = useNavigate();
  const [section, setSection] = useState('overview');
  const [admin, setAdmin] = useState(null);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    if (!getToken()) {
      setChecking(false);
      return;
    }
    let active = true;
    api.admin.get('/admin/me')
      .then((data) => { if (active) setAdmin(data.admin); })
      .catch(() => { if (active) clearToken(); })
      .finally(() => { if (active) setChecking(false); });
    return () => { active = false; };
  }, []);

  if (!getToken()) return <Navigate to="/masuk-admin" replace />;

  if (checking) return <div className="loader"><span className="spinner" aria-hidden="true" /> Memeriksa sesi admin...</div>;

  const current = NAV.find((item) => item.id === section) || NAV[0];
  const logout = () => {
    clearToken();
    navigate('/masuk-admin', { replace: true });
  };

  const renderSection = () => {
    switch (section) {
      case 'events': return <EventsManager />;
      case 'candidates': return <CandidatesManager />;
      case 'gifts': return <GiftTiersManager />;
      case 'content': return <ContentManager />;
      case 'transactions': return <TransactionsManager />;
      case 'settings': return <SettingsManager />;
      default: return <Overview />;
    }
  };

  return (
    <div className="admin-shell">
      <aside className="admin-side">
        <div className="brand"><span className="brand-mark">V</span><span>Votera</span></div>
        <nav className="admin-nav" aria-label="Navigasi admin">
          {NAV.map(({ id, label, icon: Icon }) => (
            <button
              type="button"
              key={id}
              className={section === id ? 'active' : ''}
              aria-current={section === id ? 'page' : undefined}
              onClick={() => setSection(id)}
            >
              <Icon size={17} aria-hidden="true" /> {label}
            </button>
          ))}
        </nav>
        <div className="admin-side-foot">
          Mode sandbox aktif. Semua pembayaran adalah simulasi.
          <br /><button type="button" className="btn btn-sm btn-ghost" style={{ marginTop: '0.6rem' }} onClick={logout}><LogOut size={14} aria-hidden="true" /> Keluar</button>
        </div>
      </aside>

      <main className="admin-main">
        <div className="admin-top">
          <div>
            <h1>{current.title}</h1>
            <p>{current.subtitle}</p>
          </div>
          <div className="admin-user">
            <span className="admin-avatar">{(admin?.username || 'A').slice(0, 1).toUpperCase()}</span>
            <span><strong style={{ display: 'block', fontSize: '0.85rem' }}>{admin?.username || 'Admin'}</strong><span className="hint">Super Admin</span></span>
            <button type="button" className="btn btn-ghost btn-sm" onClick={logout}><LogOut size={15} aria-hidden="true" /> Keluar</button>
          </div>
        </div>
        <div key={section} className="fade-in">{renderSection()}</div>
      </main>
    </div>
  );
}
