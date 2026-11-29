import { Suspense, useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Camera, Mail, Menu, Music2, X } from 'lucide-react';
import RouteLoader from './RouteLoader.jsx';

export default function Layout() {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <div className="page-shell">
      <a
        className="skip-link"
        href="#konten"
        onClick={(e) => { e.preventDefault(); document.getElementById('konten')?.focus(); }}
      >
        Lewati ke konten
      </a>
      <header className="site-header">
        <div className="wrap nav-row">
          <Link to="/" className="brand" onClick={close}>
            <span className="brand-mark">V</span>
            <span>Votera</span>
          </Link>
          <nav className={`nav-links ${open ? 'open' : ''}`} aria-label="Navigasi utama">
            <NavLink to="/" end onClick={close} className={({ isActive }) => (isActive ? 'active' : '')}>Beranda</NavLink>
            <NavLink to="/event" onClick={close}>Event</NavLink>
            <NavLink to="/cara-kerja" onClick={close}>Cara kerja</NavLink>
            <NavLink to="/bantuan" onClick={close}>Bantuan</NavLink>
          </nav>
          <div className="nav-actions">
            <Link to="/masuk-admin" className="btn btn-ghost btn-sm">Masuk Admin</Link>
            <button
              type="button"
              className="menu-button"
              aria-label={open ? 'Tutup menu' : 'Buka menu'}
              aria-expanded={open}
              onClick={() => setOpen((value) => !value)}
            >
              {open ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>
      </header>

      <main className="page-main" id="konten" tabIndex={-1}>
        <Suspense fallback={<RouteLoader />}>
          <Outlet />
        </Suspense>
      </main>

      <footer className="site-footer">
        <div className="wrap">
          <div className="footer-grid">
            <div>
              <Link to="/" className="brand"><span className="brand-mark">V</span><span>Votera</span></Link>
              <p style={{ maxWidth: '24rem', marginTop: '1rem', fontSize: '0.82rem', lineHeight: 1.7 }}>
                Platform dukungan berbayar untuk event dan kompetisi di Indonesia. Dukungan tercatat setelah pembayaran dikonfirmasi sistem.
              </p>
              <div style={{ display: 'flex', gap: '0.6rem', marginTop: '1.2rem' }}>
                <a href="https://instagram.com" aria-label="Instagram"><Camera size={19} /></a>
                <a href="https://tiktok.com" aria-label="TikTok"><Music2 size={19} /></a>
                <a href="mailto:halo@votera.id" aria-label="Email"><Mail size={19} /></a>
              </div>
            </div>
            <div>
              <h3>Produk</h3>
              <ul>
                <li><Link to="/">Voting dukungan</Link></li>
                <li><Link to="/cara-kerja">Cara kerja</Link></li>
                <li><Link to="/bantuan">Pertanyaan umum</Link></li>
              </ul>
            </div>
            <div>
              <h3>Penyelenggara</h3>
              <ul>
                <li><Link to="/masuk-admin">Panel admin</Link></li>
                <li><Link to="/cara-kerja">Laporan bagi hasil</Link></li>
                <li><Link to="/bantuan">Kebijakan voting</Link></li>
              </ul>
            </div>
            <div>
              <h3>Hubungi kami</h3>
              <ul>
                <li><a href="mailto:halo@votera.id">halo@votera.id</a></li>
                <li><a href="https://wa.me/6281234567890">WhatsApp 0812-3456-7890</a></li>
                <li>Jakarta, Indonesia</li>
              </ul>
            </div>
          </div>
          <div className="footer-bottom">
            <span>© {new Date().getFullYear()} Votera. Seluruh hak dilindungi.</span>
            <span>Dibuat untuk penyelenggara dan pendukung Indonesia.</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
